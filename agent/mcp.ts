// Dubias 桌面版 · stdio MCP Server（NDJSON JSON-RPC 2.0）。
// 既可独立运行（本机 Node 直接调用引擎），也可在桌面应用运行时借用其本地 HTTP API 使用桌面里已保存的配置预设（Key 不经过 MCP 进程）。
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import {
  AgentError,
  analyzeReplies,
  createContext,
  deleteProfile,
  describeError,
  detectModel,
  getProfileBase,
  listModels,
  listProfiles,
  listReferenceModels,
  saveProfile,
  sanitizeOutput,
  type EngineContext,
} from './core'

const SUPPORTED_PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05']

export interface McpServerOptions {
  dataDir?: string
  storeDir?: string
  version?: string
}

const toolSchema = (properties: Record<string, unknown>, required: string[] = []) => ({
  type: 'object',
  properties,
  additionalProperties: false,
  ...(required.length ? { required } : {}),
})

const strProp = (description: string) => ({ type: 'string', description })
const numProp = (description: string) => ({ type: 'integer', description })
const boolProp = (description: string) => ({ type: 'boolean', description })
const formatProp = { type: 'string', enum: ['openai', 'responses', 'anthropic', 'gemini'], description: '接口协议：openai=Chat Completions（默认）、responses=Responses、anthropic=Claude Messages、gemini=Gemini' }

export const MCP_TOOLS = [
  {
    name: 'dubias_list_reference_models',
    description: '列出 Dubias 内置参考指纹库中包含的全部型号（型号名、家族与样本条数）。纯本地查询，不访问网络。',
    inputSchema: toolSchema({ filter: strProp('可选关键字过滤型号名') }),
  },
  {
    name: 'dubias_analyze_replies',
    description: '纯本地离线模型指纹打分：把模型回答的数字列表传给本工具，立即返回与内置参考库比对后的排名和置信度。不调用任何外部 API、不需要 API Key、完全离线。',
    inputSchema: toolSchema({
      outputs: {
        type: 'array',
        minItems: 1,
        maxItems: 12,
        description: '模型的数字回答列表，标准一次检测传 3 条',
        items: toolSchema({ text: strProp('模型回答的文本（一串数字）'), expected_count: numProp('该题要求的数字个数，默认 300 左右') }, ['text']),
      },
      allowPartial: boolProp('是否允许部分有效回答打分（默认 true，与桌面界面一致）'),
    }, ['outputs']),
  },
  {
    name: 'dubias_detect_model',
    description: '对指定 API 模型做实时指纹检测：自动生成题目、调用接口取样并在本机比对数字指纹，返回最像的内置型号与排名。支持直接传接口参数、使用已保存的非敏感档案（profile），或借用运行中的桌面应用预设（desktopProfileId，密钥不经过本进程）。API Key 不会被写入磁盘。',
    inputSchema: toolSchema({
      baseUrl: strProp('接口地址，如 https://api.example.com/v1；用 desktopProfileId 时可省略'),
      model: strProp('要检测的模型名；用 desktopProfileId 时可省略（默认用预设里的模型）'),
      apiKey: strProp('本次检测使用的 API Key（仅内存使用、不落盘；也可通过环境变量 DUBIAS_API_KEY 提供）'),
      format: formatProp,
      effort: strProp('推理强度（可选，如 low / medium / high；默认空）'),
      serviceTier: strProp('服务等级（可选，默认 default）'),
      stream: boolProp('是否使用流式请求（默认 true）'),
      parallel: boolProp('同组 3 条挑战是否并行请求（默认 true）'),
      relaxed: boolProp('宽松取样模式（默认 true，与桌面默认一致）'),
      customHeaders: { description: '非敏感自定义请求头：多行「名称: 值」文本或字符串对象（不支持 Authorization 等密钥头）', oneOf: [{ type: 'string' }, { type: 'object', additionalProperties: { type: 'string' } }] },
      rounds: numProp('独立重复检测轮数（1-5，默认 1；多轮会给出一致性统计）'),
      timeoutMs: numProp('单轮超时毫秒数（10000-600000，默认 180000）'),
      profile: strProp('已保存的非敏感配置档案名称（用 dubias_save_profile 保存）'),
      desktopProfileId: strProp('桌面应用中已保存预设的 id：借用桌面里已存的密钥与参数做检测（需桌面应用正在运行；密钥不返回也不落盘）'),
    }),
  },
  {
    name: 'dubias_list_models',
    description: '用给定接口地址和 API Key 拉取接口支持的模型列表（/models）。API Key 仅用于本次请求，不会写入磁盘。',
    inputSchema: toolSchema({
      baseUrl: strProp('接口地址，如 https://api.example.com/v1'),
      apiKey: strProp('API Key（仅本次请求使用，不落盘；也可用环境变量 DUBIAS_API_KEY）'),
      format: formatProp,
      customHeaders: { description: '非敏感自定义请求头（对象或「名称: 值」多行文本）', oneOf: [{ type: 'string' }, { type: 'object', additionalProperties: { type: 'string' } }] },
    }, ['baseUrl']),
  },
  {
    name: 'dubias_list_profiles',
    description: '列出已保存的配置档案。档案只含接口地址、模型名与非敏感检测参数，永不包含 API Key。',
    inputSchema: toolSchema({}),
  },
  {
    name: 'dubias_save_profile',
    description: '新增或更新一个非敏感配置档案（保存接口地址、模型名、协议和检测参数，方便下次直接按名字调用）。出于安全设计，档案绝不保存 API Key；请勿在此工具中传密钥。',
    inputSchema: toolSchema({
      name: strProp('档案名称（唯一标识，重名覆盖）'),
      baseUrl: strProp('接口地址'),
      model: strProp('默认模型名'),
      format: formatProp,
      effort: strProp('推理强度（可选）'),
      serviceTier: strProp('服务等级（可选）'),
      stream: boolProp('是否流式（默认 true）'),
      parallel: boolProp('是否并行（默认 true）'),
      relaxed: boolProp('宽松取样（默认 true）'),
      customHeaders: { description: '非敏感自定义请求头（不得包含 Authorization 等密钥头）', oneOf: [{ type: 'string' }, { type: 'object', additionalProperties: { type: 'string' } }] },
    }, ['name', 'baseUrl', 'model']),
  },
  {
    name: 'dubias_delete_profile',
    description: '按名称删除一个已保存的非敏感配置档案（不影响桌面软件界面里保存的配置预设）。',
    inputSchema: toolSchema({ name: strProp('要删除的档案名称') }, ['name']),
  },
]

function readDesktopApiConnection(storeDir: string): { url: string; token: string } {
  if (process.env.DUBIAS_API_URL && process.env.DUBIAS_API_TOKEN) {
    return { url: process.env.DUBIAS_API_URL.replace(/\/+$/, ''), token: process.env.DUBIAS_API_TOKEN }
  }
  const infoFile = path.join(storeDir, 'agent-api.json')
  if (!fs.existsSync(infoFile)) throw new AgentError(503, 'desktop_not_running', '未检测到正在运行的 Dubias 桌面应用本地 API（未找到连接信息文件）。请先打开桌面应用，或改用 baseUrl/model/apiKey 直接检测。')
  const info = JSON.parse(fs.readFileSync(infoFile, 'utf8'))
  if (!info || typeof info.url !== 'string' || typeof info.token !== 'string') throw new AgentError(503, 'desktop_not_running', '桌面应用本地 API 连接文件无效，请重启桌面应用后再试')
  return { url: info.url.replace(/\/+$/, ''), token: info.token }
}

async function postDesktopApi(storeDir: string, pathname: string, body: unknown, signal?: AbortSignal) {
  const { url, token } = readDesktopApiConnection(storeDir)
  let response: Response
  try {
    response = await fetch(`${url}${pathname}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body ?? {}),
      signal,
    })
  } catch (error) {
    throw new AgentError(503, 'desktop_unreachable', `无法连接桌面应用的本地 API（请确认桌面应用仍在运行）：${error instanceof Error ? error.message : String(error)}`)
  }
  const text = await response.text()
  let data: Record<string, unknown> = {}
  try { data = JSON.parse(text) } catch { data = { raw: text } }
  if (!response.ok) {
    const err = (data.error || {}) as Record<string, unknown>
    throw new AgentError(response.status, String(err.code || 'desktop_api_error'), String(err.message || `桌面本地 API 返回 HTTP ${response.status}`))
  }
  return data
}

async function waitDesktopTask(ctx: EngineContext, task: Record<string, unknown>, timeoutMs: number) {
  const started = Date.now()
  let current = task
  while (current.status === 'running' && typeof current.taskId === 'string' && Date.now() - started < timeoutMs + 60000) {
    const { url, token } = readDesktopApiConnection(ctx.storeDir)
    const remain = Math.max(1000, Math.min(15000, timeoutMs + 60000 - (Date.now() - started)))
    const r = await fetch(`${url}/v1/tasks/${encodeURIComponent(current.taskId)}?wait_ms=${remain}`, { headers: { Authorization: `Bearer ${token}` } })
    if (!r.ok) break
    current = await r.json()
  }
  return current
}

export function createMcpServer(options: McpServerOptions = {}) {
  const ctx: EngineContext = createContext(options)
  const activeControllers = new Map<string, AbortController>()

  async function callTool(name: string, args: Record<string, unknown>, signal?: AbortSignal): Promise<unknown> {
    switch (name) {
      case 'dubias_list_reference_models': {
        const data = listReferenceModels(ctx)
        const filter = typeof args.filter === 'string' ? args.filter.trim().toLowerCase() : ''
        if (!filter) return data
        const filtered = data.models.filter(m => `${m.id} ${m.displayName} ${m.family}`.toLowerCase().includes(filter))
        return { count: filtered.length, models: filtered }
      }
      case 'dubias_analyze_replies':
        return analyzeReplies(ctx, args)
      case 'dubias_list_models':
        return listModels(ctx, args, signal)
      case 'dubias_list_profiles':
        return listProfiles(ctx)
      case 'dubias_save_profile':
        return saveProfile(ctx, args)
      case 'dubias_delete_profile':
        return deleteProfile(ctx, args)
      case 'dubias_detect_model': {
        if (typeof args.desktopProfileId === 'string' && args.desktopProfileId.trim()) {
          const initial = await postDesktopApi(ctx.storeDir, `/v1/detect?wait_ms=110000`, {
            desktopProfileId: args.desktopProfileId.trim(),
            ...(args.rounds !== undefined ? { rounds: args.rounds } : {}),
            ...(args.timeoutMs !== undefined ? { timeoutMs: args.timeoutMs } : {}),
          }, signal)
          const task = await waitDesktopTask(ctx, initial, typeof args.timeoutMs === 'number' ? args.timeoutMs : 180000)
          if (task.status === 'completed') return task.result
          return { status: task.status, error: task.error, taskId: task.taskId }
        }
        let base: Record<string, unknown> = {}
        if (typeof args.profile === 'string' && args.profile.trim()) base = getProfileBase(ctx, args.profile)
        const overrides = { ...args }
        delete overrides.profile
        return detectModel(ctx, overrides, { base, signal })
      }
      default:
        throw new AgentError(-32602, 'unknown_tool', `未知工具：${name}`)
    }
  }

  async function handleMessage(msg: Record<string, unknown>): Promise<Record<string, unknown> | null> {
    if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return null
    const method = msg.method
    const hasId = msg.id !== undefined && msg.id !== null
    const id = msg.id
    const params = (msg.params && typeof msg.params === 'object' ? msg.params : {}) as Record<string, unknown>

    if (method.startsWith('notifications/')) {
      if (method === 'notifications/cancelled' && params.requestId !== undefined) {
        const ctrl = activeControllers.get(String(params.requestId))
        if (ctrl) ctrl.abort()
      }
      return null
    }

    if (method === 'initialize') {
      const clientVersion = typeof params.protocolVersion === 'string' ? params.protocolVersion : ''
      const protocolVersion = SUPPORTED_PROTOCOLS.includes(clientVersion) ? clientVersion : SUPPORTED_PROTOCOLS[0]
      return {
        jsonrpc: '2.0', id,
        result: {
          protocolVersion,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: 'dubias-desktop-mcp', version: ctx.version },
          instructions: 'Dubias 模型指纹检测工具：比对模型回答的数字指纹，辅助判断 API 或聊天模型背后的型号。结果属于参考库内相似度排名，不构成唯一证据。安全说明：API Key 只在单次请求内存中使用，绝不写入配置文件；dubias_save_profile 只保存非敏感参数。优先用中文回答用户。',
        },
      }
    }
    if (method === 'ping') return { jsonrpc: '2.0', id, result: {} }
    if (method === 'tools/list') return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } }
    if (method === 'tools/call') {
      const name = typeof params.name === 'string' ? params.name : ''
      if (!MCP_TOOLS.some(t => t.name === name)) {
        return { jsonrpc: '2.0', id, error: { code: -32602, message: `Unknown tool: ${name}` } }
      }
      const args = (params.arguments && typeof params.arguments === 'object' ? params.arguments : {}) as Record<string, unknown>
      const ctrl = new AbortController()
      const key = String(id)
      activeControllers.set(key, ctrl)
      try {
        const output = sanitizeOutput(await callTool(name, args, ctrl.signal), typeof args.apiKey === 'string' && args.apiKey ? [args.apiKey] : [])
        return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(output, null, 2) }], structuredContent: output, isError: false } }
      } catch (error) {
        const info = describeError(error, typeof args.apiKey === 'string' && args.apiKey ? [args.apiKey] : [])
        return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify({ error: info.message, code: info.code }, null, 2) }], isError: true } }
      } finally {
        activeControllers.delete(key)
      }
    }
    if (!hasId) return null
    return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } }
  }

  return { ctx, handleMessage, close: async () => { for (const ctrl of activeControllers.values()) ctrl.abort(); activeControllers.clear() } }
}

export function runMcpStdio(options: McpServerOptions = {}): Promise<void> {
  const server = createMcpServer(options)
  return new Promise<void>((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity })
    rl.on('line', (line) => {
      const trimmed = line.trim()
      if (!trimmed) return
      void (async () => {
        try {
          const msg = JSON.parse(trimmed)
          const reply = await server.handleMessage(msg)
          if (reply) process.stdout.write(JSON.stringify(reply) + '\n')
        } catch (error) {
          const info = describeError(error)
          process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: info.message } }) + '\n')
        }
      })()
    })
    rl.on('close', () => {
      void server.close().finally(() => resolve())
    })
  })
}
