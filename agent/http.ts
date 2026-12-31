// Dubias 桌面版本地 HTTP API 服务：只监听 127.0.0.1，强制随机令牌鉴权，拒绝浏览器跨源请求。
// 所有输出经过 sanitizeOutput，绝不向调用方返回桌面里存的明文 API Key。
import http from 'node:http'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {
  AgentError,
  SERVICE_NAME,
  DEFAULT_API_PORT,
  analyzeReplies,
  detectModel,
  listModels,
  listReferenceModels,
  listProfiles,
  saveProfile,
  deleteProfile,
  getProfileBase,
  sanitizeOutput,
  type EngineContext,
} from './core'

const MAX_BODY_BYTES = 2 * 1024 * 1024
const MAX_HISTORY = 50
const MAX_CONCURRENT_DETECT = 2

interface TaskRecord {
  id: string
  kind: 'detect'
  status: 'running' | 'completed' | 'failed' | 'cancelled'
  createdAt: string
  finishedAt?: string
  progress: { round: number; rounds: number; completed: number; total: number; accepted: number }
  result?: unknown
  error?: { message: string; code?: string; httpStatus?: number }
  model?: string
  controller: AbortController
  secrets: string[]
  promise?: Promise<void>
}

export interface DesktopProfileView {
  id: string
  name: string
  baseUrl: string
  model: string
  format: string
  effort: string
  serviceTier: string
  stream: boolean
  parallel: boolean
  relaxed: boolean
  customHeaders: string
  hasApiKey: boolean
}

export interface AgentHttpServerOptions {
  ctx: EngineContext
  port?: number
  maxConcurrent?: number
  /** 从渲染进程 localStorage 只读取出桌面已保存预设（主进程内部使用，原对象含 Key，绝不直接出网）。 */
  loadDesktopProfiles?: () => Promise<Record<string, unknown>[]>
}

export interface RunningAgentServer {
  url: string
  host: string
  port: number
  token: string
  infoFile: string
  close: () => Promise<void>
}

function publicTask(t: TaskRecord) {
  return {
    taskId: t.id,
    kind: t.kind,
    status: t.status,
    createdAt: t.createdAt,
    finishedAt: t.finishedAt,
    progress: t.progress,
    ...(t.model ? { model: t.model } : {}),
    ...(t.result !== undefined ? { result: t.result } : {}),
    ...(t.error ? { error: t.error } : {}),
  }
}

function toDesktopView(raw: Record<string, unknown>): DesktopProfileView {
  const b = (k: string, def: unknown) => raw[k] === undefined ? def : raw[k]
  return {
    id: String(raw.id || ''),
    name: String(raw.name || ''),
    baseUrl: String(raw.baseUrl || ''),
    model: String(raw.model || ''),
    format: String(raw.format || 'openai'),
    effort: String(raw.effort || ''),
    serviceTier: String(b('serviceTier', 'default')),
    stream: Boolean(b('stream', true)),
    parallel: Boolean(b('parallel', true)),
    relaxed: Boolean(b('relaxed', true)),
    customHeaders: String(raw.customHeaders || ''),
    hasApiKey: Boolean(raw.apiKey),
  }
}

export async function startAgentHttpServer(options: AgentHttpServerOptions): Promise<RunningAgentServer> {
  const { ctx } = options
  const infoFile = path.join(ctx.storeDir, 'agent-api.json')
  const host = '127.0.0.1'
  const requestedPort = options.port !== undefined ? options.port : (Number(process.env.DUBIAS_API_PORT) || DEFAULT_API_PORT)

  // 令牌存放在当前用户的私有数据目录（不在源码/安装包内），跨重启复用，方便接入软件只配置一次。
  let token = ''
  try {
    const prev = JSON.parse(fs.readFileSync(infoFile, 'utf8'))
    if (prev && typeof prev.token === 'string' && prev.token.length >= 32) token = prev.token
  } catch { /* 首次启动生成新令牌 */ }
  if (!token) token = crypto.randomBytes(32).toString('hex')
  const tokenBuf = Buffer.from(token, 'utf8')

  const tasks = new Map<string, TaskRecord>()
  const startedAt = Date.now()

  const prune = () => {
    const finished = [...tasks.values()].filter(t => t.status !== 'running').sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    while (finished.length > MAX_HISTORY) {
      const oldest = finished.shift()
      if (oldest) tasks.delete(oldest.id)
    }
  }

  const launchDetect = (input: Record<string, unknown>, base?: Record<string, unknown>): TaskRecord => {
    const runningCount = [...tasks.values()].filter(t => t.status === 'running').length
    if (runningCount >= (options.maxConcurrent ?? MAX_CONCURRENT_DETECT)) {
      throw new AgentError(429, 'busy', `当前已有 ${runningCount} 个检测任务正在运行，请等待完成后再提交`)
    }
    const id = crypto.randomUUID()
    const controller = new AbortController()
    const secretPool = [
      typeof input.apiKey === 'string' ? input.apiKey : '',
      ...(base && typeof base.apiKey === 'string' ? [base.apiKey] : []),
      process.env.DUBIAS_API_KEY || '',
    ].filter(Boolean)
    const task: TaskRecord = {
      id,
      kind: 'detect',
      status: 'running',
      createdAt: new Date().toISOString(),
      progress: { round: 1, rounds: Number(input.rounds) || 1, completed: 0, total: 3, accepted: 0 },
      model: typeof input.model === 'string' ? input.model : base && typeof base.model === 'string' ? base.model : undefined,
      controller,
      secrets: secretPool,
    }
    task.promise = (async () => {
      try {
        const result = await detectModel(ctx, input, {
          base,
          signal: controller.signal,
          onProgress: p => { task.progress = p },
        })
        if (controller.signal.aborted) {
          task.status = 'cancelled'
        } else {
          task.status = 'completed'
          task.result = result
        }
      } catch (error) {
        const err = error as { code?: string; message?: string }
        task.status = controller.signal.aborted || err?.code === 'aborted' ? 'cancelled' : 'failed'
        if (task.status === 'failed') {
          task.error = { message: err?.message || String(error), code: err?.code }
        }
      } finally {
        task.finishedAt = new Date().toISOString()
        prune()
      }
    })()
    tasks.set(id, task)
    return task
  }

  const readBody = (req: http.IncomingMessage): Promise<Record<string, unknown>> => new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new AgentError(413, 'body_too_large', '请求体过大（上限 2 MiB）'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8').trim()
        if (!text) return resolve({})
        const parsed = JSON.parse(text)
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return reject(new AgentError(400, 'invalid_json', 'JSON 请求体必须是对象'))
        resolve(parsed as Record<string, unknown>)
      } catch (e) {
        if (e instanceof AgentError) reject(e)
        else reject(new AgentError(400, 'invalid_json', 'JSON 请求体解析失败'))
      }
    })
    req.on('error', () => reject(new AgentError(400, 'request_aborted', '读取请求失败')))
  })

  const handle = async (req: http.IncomingMessage, res: http.ServerResponse) => {
    const send = (status: number, payload: unknown, secrets: string[] = []) => {
      if (res.writableEnded || res.destroyed) return
      const body = JSON.stringify(sanitizeOutput(payload, secrets))
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      })
      res.end(body)
    }

    try {
      // 防浏览器网页跨站调用：任何带 Origin 头的请求一律拒绝（非浏览器软件不会带 Origin）。
      if (req.headers.origin) {
        return send(403, { error: { code: 'browser_origin_forbidden', message: '本接口只供本机命令行工具、Agent 或服务端软件调用，不接受浏览器来源请求' } })
      }
      if (req.method === 'OPTIONS') {
        return send(403, { error: { code: 'cors_disabled', message: '本接口不开放 CORS' } })
      }

      const url = new URL(req.url || '/', `http://${host}`)
      const pathname = url.pathname.replace(/\/+$/, '') || '/'

      if (pathname === '/v1/health' && req.method === 'GET') {
        return send(200, { ok: true, name: SERVICE_NAME, version: ctx.version, uptimeMs: Date.now() - startedAt, runningTasks: [...tasks.values()].filter(t => t.status === 'running').length })
      }

      // 除 health 外全部强制 Bearer 令牌鉴权（常量时间比较）。
      const auth = req.headers.authorization || ''
      const got = auth.startsWith('Bearer ') ? auth.slice(7).trim() : ''
      const gotBuf = Buffer.from(got, 'utf8')
      if (gotBuf.length !== tokenBuf.length || !crypto.timingSafeEqual(gotBuf, tokenBuf)) {
        res.setHeader('WWW-Authenticate', 'Bearer')
        return send(401, { error: { code: 'unauthorized', message: '缺少或无效的访问令牌，请在请求头携带 Authorization: Bearer <token>' } })
      }

      if (req.method !== 'GET') {
        const ct = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase()
        if (ct !== 'application/json') return send(415, { error: { code: 'unsupported_media_type', message: '请求体必须使用 Content-Type: application/json' } })
      }

      if (pathname === '/v1/reference/models' && req.method === 'GET') {
        return send(200, listReferenceModels(ctx))
      }
      if (pathname === '/v1/analyze' && req.method === 'POST') {
        const body = await readBody(req)
        return send(200, analyzeReplies(ctx, body))
      }
      if (pathname === '/v1/models' && req.method === 'POST') {
        const body = await readBody(req)
        const result = await listModels(ctx, body)
        const key = typeof body.apiKey === 'string' ? body.apiKey : ''
        return send(200, result, key ? [key] : [])
      }
      if (pathname === '/v1/profiles' && req.method === 'GET') {
        return send(200, listProfiles(ctx))
      }
      if (pathname === '/v1/profiles' && req.method === 'POST') {
        const body = await readBody(req)
        const incomingKey = typeof body.apiKey === 'string' ? body.apiKey : ''
        return send(200, saveProfile(ctx, body), incomingKey ? [incomingKey] : [])
      }
      if (pathname.startsWith('/v1/profiles/') && req.method === 'DELETE') {
        const name = decodeURIComponent(pathname.slice('/v1/profiles/'.length))
        return send(200, deleteProfile(ctx, { name }))
      }

      if (pathname === '/v1/desktop-profiles' && req.method === 'GET') {
        if (!options.loadDesktopProfiles) return send(503, { error: { code: 'unavailable', message: '桌面配置读取不可用' } })
        const list = await options.loadDesktopProfiles()
        return send(200, { profiles: list.map(p => toDesktopView(p)), note: '返回的桌面预设已脱敏（不含明文 API Key）。要用桌面已存的密钥做检测，请把 desktopProfileId 传给 /v1/detect。' })
      }

      if (pathname === '/v1/detect' && req.method === 'POST') {
        const body = await readBody(req)
        let base: Record<string, unknown> | undefined
        let extraSecrets: string[] = []
        const profileName = typeof body.profile === 'string' ? body.profile.trim() : ''
        const desktopId = typeof body.desktopProfileId === 'string' ? body.desktopProfileId.trim() : ''
        if (profileName && desktopId) throw new AgentError(400, 'invalid_param', 'profile 与 desktopProfileId 只能二选一')
        if (profileName) base = getProfileBase(ctx, profileName)
        if (desktopId) {
          if (!options.loadDesktopProfiles) throw new AgentError(503, 'unavailable', '桌面预设读取不可用')
          const all = await options.loadDesktopProfiles()
          const found = all.find(p => String(p.id) === desktopId)
          if (!found) throw new AgentError(404, 'profile_not_found', '桌面应用中不存在该 desktopProfileId 的预设')
          // Key 仅保留在主进程内存中，直接交给引擎发往目标接口，永不写回响应。
          base = {
            baseUrl: found.baseUrl, model: found.model, format: found.format, effort: found.effort,
            serviceTier: found.serviceTier, stream: found.stream, parallel: found.parallel, relaxed: found.relaxed,
            customHeaders: found.customHeaders, apiKey: found.apiKey,
          }
          if (typeof found.apiKey === 'string' && found.apiKey) extraSecrets = [found.apiKey]
        }
        const directKey = typeof body.apiKey === 'string' ? body.apiKey : ''
        const secrets = [...(directKey ? [directKey] : []), ...extraSecrets]
        const task = launchDetect(body, base)
        const waitMsRaw = Number(url.searchParams.get('wait_ms'))
        const waitMs = Number.isFinite(waitMsRaw) && waitMsRaw > 0 ? Math.min(Math.floor(waitMsRaw), 120000) : 0
        if (waitMs > 0 && task.promise) {
          await Promise.race([task.promise, new Promise(resolve => setTimeout(resolve, waitMs))])
        }
        return send(task.status === 'running' ? 202 : 200, publicTask(task), secrets)
      }

      if (pathname === '/v1/tasks' && req.method === 'GET') {
        return send(200, { tasks: [...tasks.values()].map(t => publicTask(t)) })
      }
      if (pathname.startsWith('/v1/tasks/')) {
        const rest = pathname.slice('/v1/tasks/'.length)
        const [id, action] = rest.split('/')
        const task = tasks.get(id)
        if (!task) return send(404, { error: { code: 'not_found', message: '未找到该任务（可能已完成太久被清理，或桌面应用重启过）' } })
        if (!action && req.method === 'GET') {
          const waitMsRaw = Number(url.searchParams.get('wait_ms'))
          const waitMs = Number.isFinite(waitMsRaw) && waitMsRaw > 0 ? Math.min(Math.floor(waitMsRaw), 120000) : 0
          if (waitMs > 0 && task.promise) await Promise.race([task.promise, new Promise(r => setTimeout(r, waitMs))])
          return send(200, publicTask(task))
        }
        if (action === 'cancel' && req.method === 'POST') {
          await readBody(req)
          if (task.status === 'running') task.controller.abort()
          if (task.promise) await Promise.race([task.promise, new Promise(r => setTimeout(r, 5000))])
          return send(200, publicTask(task))
        }
      }

      return send(404, { error: { code: 'not_found', message: `未找到接口路径：${req.method} ${pathname}` } })
    } catch (error) {
      if (error instanceof AgentError) {
        return send(error.status >= 500 ? 502 : error.status, { error: { code: error.code, message: error.message } })
      }
      const message = error instanceof Error ? error.message : String(error)
      return send(500, { error: { code: 'internal_error', message: message.replace(/sk-[A-Za-z0-9_-]+/g, '[REDACTED]') } })
    }
  }

  const server = http.createServer((req, res) => {
    void handle(req, res)
  })

  const maxPort = requestedPort === 0 ? 0 : requestedPort + 20
  let boundPort = -1
  for (let candidate = requestedPort; ; candidate++) {
    try {
      await new Promise<void>((resolve, reject) => {
        const onError = (err: NodeJS.ErrnoException) => { server.off('listening', onListening); reject(err) }
        const onListening = () => { server.off('error', onError); resolve() }
        server.once('error', onError)
        server.once('listening', onListening)
        server.listen(candidate, host)
      })
      const addr = server.address()
      boundPort = typeof addr === 'object' && addr ? addr.port : candidate
      break
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      if (code === 'EADDRINUSE' && maxPort > requestedPort && candidate < maxPort) continue
      throw error
    }
  }

  const url = `http://${host}:${boundPort}`
  const discovery = { name: SERVICE_NAME, url, host, port: boundPort, token, pid: process.pid, startedAt: new Date().toISOString(), version: ctx.version }
  fs.writeFileSync(infoFile, JSON.stringify(discovery, null, 2), { encoding: 'utf8', mode: 0o600 })

  let closed = false
  return {
    url,
    host,
    port: boundPort,
    token,
    infoFile,
    close: async () => {
      if (closed) return
      closed = true
      for (const t of tasks.values()) if (t.status === 'running') t.controller.abort()
      await new Promise<void>(resolve => server.close(() => resolve()))
      try {
        const cur = JSON.parse(fs.readFileSync(infoFile, 'utf8'))
        if (cur && cur.pid === process.pid) fs.unlinkSync(infoFile)
      } catch { /* 忽略清理失败 */ }
    },
  }
}
