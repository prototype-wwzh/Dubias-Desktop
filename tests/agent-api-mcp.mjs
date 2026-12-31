// Agent 接入（本地 HTTP API + stdio MCP）端到端测试。
// 全程使用隔离的临时用户目录与人为编写的测试假 Key，绝不读取或写入正式用户目录，绝不使用真实密钥。
// 运行：node tests/agent-api-mcp.mjs
// 打包产物测试：DUBIAS_EXE=release/win-unpacked/Dubias.exe node tests/agent-api-mcp.mjs
import { _electron as electron } from 'playwright-core'
import { spawn } from 'node:child_process'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PROFILES_STORAGE_KEY = 'fingerpoint-detect-profiles-v1'
const DIRECT_KEY = 'sk-test-direct-agent-canary-0001'
const PROFILE_KEY = 'sk-test-profile-agent-canary-0002'
const DESKTOP_KEY = 'sk-test-desktop-agent-canary-0003'
const ALL_CANARIES = [DIRECT_KEY, PROFILE_KEY, DESKTOP_KEY]
const TARGET_MODEL = 'qwen3.8-max-0902'

let passed = 0
let failed = 0
function check(name, ok, detail = '') {
  if (ok) { passed++; console.log(`PASS  ${name}${detail ? `  — ${detail}` : ''}`) }
  else { failed++; console.error(`FAIL  ${name}${detail ? `  — ${detail}` : ''}`) }
}

const fixture = JSON.parse(fs.readFileSync(path.join(root, 'tests', 'fixtures', 'replies.json'), 'utf8'))[TARGET_MODEL]
const serverHits = { completions: 0, lastAuth: null, lastCustomHeader: null, protocols: {} }

function sseRespond(res, events) {
  res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache' })
  let i = 0
  const timer = setInterval(() => {
    if (i < events.length) {
      res.write(`data: ${typeof events[i] === 'string' ? events[i] : JSON.stringify(events[i])}\n\n`)
      i++
    } else {
      clearInterval(timer)
      res.end()
    }
  }, 8)
}

const mock = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url.endsWith('/v1/models')) {
    serverHits.lastAuth = req.headers.authorization || null
    serverHits.lastCustomHeader = req.headers['x-custom-tag'] || null
    if (req.url.startsWith('/err401')) {
      res.writeHead(401, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ error: { message: `Invalid API key provided: ${req.headers.authorization || ''}` } }))
      return
    }
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ object: 'list', data: [{ id: 'mock-model-a' }, { id: 'mock-model-b' }] }))
    return
  }
  if (req.method === 'POST' && (req.url.endsWith('/v1/responses') || req.url.endsWith('/v1/messages') || req.url.includes(':streamGenerateContent'))) {
    let raw = ''
    req.on('data', c => (raw += c))
    req.on('end', () => {
      const isResponses = req.url.endsWith('/v1/responses')
      const isAnthropic = req.url.endsWith('/v1/messages')
      const kind = isResponses ? 'responses' : isAnthropic ? 'anthropic' : 'gemini'
      serverHits.protocols[kind] = {
        auth: req.headers.authorization || null,
        xApiKey: req.headers['x-api-key'] || null,
        xGoogKey: req.headers['x-goog-api-key'] || null,
        anthropicVersion: req.headers['anthropic-version'] || null,
      }
      const body = JSON.parse(raw)
      let promptText = ''
      if (kind === 'gemini') {
        promptText = (body.contents || []).flatMap(c => c.parts || []).map(p => String(p.text || '')).join('\n')
      } else {
        const list = kind === 'responses' ? body.input : body.messages
        promptText = (Array.isArray(list) ? list : []).map(m => typeof m.content === 'string' ? m.content : (Array.isArray(m.content) ? m.content.map(p => String(p.text || '')).join('') : '')).join('\n')
      }
      const count = (promptText.match(/\d+/g) || []).map(Number).find(n => n >= 285 && n <= 340) || 300
      const source = fixture[serverHits.completions++ % fixture.length].numbers
      const answer = source.slice(0, count).join(', ')
      const parts = answer.match(/[\s\S]{1,240}/g) || []
      if (kind === 'responses') {
        const events = parts.map(p => ({ type: 'response.output_text.delta', delta: p }))
        events.push({ type: 'response.completed', response: { status: 'completed', model: body.model, output: [{ type: 'message', content: [{ type: 'output_text', text: answer }] }] } })
        sseRespond(res, events)
      } else if (kind === 'anthropic') {
        const events = [{ type: 'message_start', message: { id: 'msg_1', model: body.model, usage: { input_tokens: 10, output_tokens: 1 } } },
          { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }]
        for (const p of parts) events.push({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: p } })
        events.push({ type: 'content_block_stop', index: 0 }, { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 300 } }, { type: 'message_stop' })
        sseRespond(res, events)
      } else {
        const events = parts.map(p => ({ candidates: [{ index: 0, content: { role: 'model', parts: [{ text: p }] } }], modelVersion: body.model }))
        events.push({ candidates: [{ index: 0, finishReason: 'STOP', content: { role: 'model', parts: [] } }], modelVersion: body.model })
        sseRespond(res, events)
      }
    })
    return
  }
  if (req.method === 'POST' && req.url.endsWith('/v1/chat/completions')) {
    let raw = ''
    req.on('data', c => (raw += c))
    req.on('end', () => {
      serverHits.completions++
      serverHits.lastAuth = req.headers.authorization || null
      serverHits.lastCustomHeader = req.headers['x-custom-tag'] || null
      if (req.url.startsWith('/err401')) {
        res.writeHead(401, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ error: { message: `Bad key: ${req.headers.authorization || ''}` } }))
        return
      }
      const body = JSON.parse(raw)
      const prompt = (body.messages || []).map(m => String(m.content ?? '')).join('\n')
      const count = (prompt.match(/\d+/g) || []).map(Number).find(n => n >= 285 && n <= 340) || 300
      const source = fixture[(serverHits.completions - 1) % fixture.length].numbers
      const answer = source.slice(0, count).join(', ')
      const chunks = answer.match(/[\s\S]{1,240}/g) || []
      res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache' })
      let i = 0
      const timer = setInterval(() => {
        if (i < chunks.length) {
          res.write(`data: ${JSON.stringify({ id: 'mock', choices: [{ index: 0, delta: { content: chunks[i++] } }] })}\n\n`)
        } else {
          clearInterval(timer)
          res.write(`data: ${JSON.stringify({ id: 'mock', choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] })}\n\n`)
          res.write('data: [DONE]\n\n')
          res.end()
        }
      }, 15)
    })
    return
  }
  res.writeHead(404)
  res.end('{}')
})

await new Promise(resolve => mock.listen(0, '127.0.0.1', resolve))
const mockBase = `http://127.0.0.1:${mock.address().port}/v1`
const mockErrBase = `http://127.0.0.1:${mock.address().port}/err401/v1`

const userData = path.join(root, 'tests', 'output', `agent-http-ud-${Date.now()}`)
const mcpStore = path.join(root, 'tests', 'output', `agent-mcp-ud-${Date.now()}`)
fs.mkdirSync(userData, { recursive: true })
fs.mkdirSync(mcpStore, { recursive: true })

const packagedExe = process.env.DUBIAS_EXE
const resolvedExe = packagedExe ? path.resolve(root, packagedExe) : ''
const mcpScriptPath = packagedExe
  ? path.join(path.dirname(resolvedExe), 'resources', 'agent', 'mcp-server.cjs')
  : path.join(root, 'electron', 'mcp-server.cjs')
const mcpRuntimeExe = packagedExe ? resolvedExe : path.join(root, 'node_modules', 'electron', 'dist', 'electron.exe')

const env = { ...process.env, DUBIAS_USER_DATA: userData, DUBIAS_DISABLE_GPU: '1', DUBIAS_API_PORT: '0' }
delete env.ELECTRON_RUN_AS_NODE

let app = null
const mcpChildren = []

async function httpCall(base, token, method, pathname, body, extraHeaders = {}) {
  const headers = { ...extraHeaders }
  if (token !== null && token !== undefined) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const res = await fetch(`${base}${pathname}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined })
  const text = await res.text()
  let json = null
  try { json = JSON.parse(text) } catch { /* ignore */ }
  return { status: res.status, text, json, headers: res.headers }
}

class McpStdioClient {
  constructor(command, args, options = {}) {
    this.proc = spawn(command, args, { stdio: ['pipe', 'pipe', 'pipe'], ...options })
    mcpChildren.push(this.proc)
    this.buf = ''
    this.nextId = 1
    this.pending = new Map()
    this.stderr = ''
    this.allStdout = ''
    this.proc.stdout.on('data', chunk => {
      const s = chunk.toString('utf8')
      this.allStdout += s
      this.buf += s
      let idx
      while ((idx = this.buf.indexOf('\n')) >= 0) {
        const line = this.buf.slice(0, idx).trim()
        this.buf = this.buf.slice(idx + 1)
        if (!line) continue
        let msg
        try { msg = JSON.parse(line) } catch { this.protocolError = `Non-JSON line on stdout: ${line.slice(0, 200)}`; continue }
        if (msg.id !== undefined && msg.id !== null && this.pending.has(String(msg.id))) {
          const p = this.pending.get(String(msg.id))
          this.pending.delete(String(msg.id))
          clearTimeout(p.timer)
          p.resolve(msg)
        }
      }
    })
    this.proc.stderr.on('data', c => { this.stderr += c.toString('utf8') })
  }

  request(method, params, timeoutMs = 120000) {
    const id = ++this.nextId
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(String(id)); reject(new Error(`MCP 请求超时：${method}；stderr=${this.stderr.slice(-300)}`)) }, timeoutMs)
      this.pending.set(String(id), { resolve, reject, timer })
      this.proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, ...(params !== undefined ? { params } : {}) }) + '\n')
    })
  }

  notify(method, params) {
    this.proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, ...(params !== undefined ? { params } : {}) }) + '\n')
  }

  async callTool(name, args, timeoutMs = 120000) {
    return this.request('tools/call', { name, arguments: args }, timeoutMs)
  }

  close() {
    return new Promise(resolve => {
      const timer = setTimeout(() => { this.proc.kill('SIGKILL'); resolve(-1) }, 10000)
      this.proc.once('exit', code => { clearTimeout(timer); resolve(code) })
      this.proc.stdin.end()
    })
  }
}

try {
  app = await electron.launch(
    packagedExe
      ? { executablePath: resolvedExe, args: ['--no-sandbox'], cwd: root, env }
      : { args: ['--no-sandbox', '.'], cwd: root, env },
  )
  const page = await app.firstWindow()
  page.setDefaultTimeout(30000)
  await page.waitForLoadState('domcontentloaded')

  // 关闭须知与新手指引
  const noticeBtn = page.getByRole('button', { name: '我已理解以上三点，继续使用' })
  if (await noticeBtn.isVisible().catch(() => false)) await noticeBtn.click()
  const guideDialog = page.getByRole('dialog').filter({ hasText: '它能帮你做什么' })
  if (await guideDialog.isVisible().catch(() => false)) await page.getByRole('button', { name: '开始使用' }).click()
  await page.locator('footer').first().waitFor({ state: 'visible', timeout: 20000 })

  // 写入一套桌面已保存预设（含测试假 Key）并刷新，让 React 状态与 localStorage 一致
  await page.evaluate(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), {
    key: PROFILES_STORAGE_KEY,
    value: {
      activeId: 'preset-test-1',
      profiles: [{
        id: 'preset-test-1', name: '测试预设A', baseUrl: mockBase, apiKey: DESKTOP_KEY, customHeaders: 'X-Custom-Tag: desktop-preset-tag',
        model: 'mock-model-a', effort: '', format: 'openai', serviceTier: 'default', stream: true, parallel: true,
        relaxed: true, autoVerify: true, tokenizerProbe: false, image: false,
      }],
    },
  })
  await page.reload()
  await page.locator('footer').first().waitFor({ state: 'visible', timeout: 20000 })

  // 等待本地 HTTP API 服务写出连接文件
  const infoFile = path.join(userData, 'agent-api.json')
  let info = null
  for (let i = 0; i < 60; i++) {
    if (fs.existsSync(infoFile)) {
      try { const parsed = JSON.parse(fs.readFileSync(infoFile, 'utf8')); if (parsed.port && parsed.token) { info = parsed; break } } catch { /* 写入中 */ }
    }
    await new Promise(r => setTimeout(r, 250))
  }
  check('桌面启动后自动开启本地 HTTP API 并写出连接信息文件', Boolean(info), info ? `url=${info.url}` : 'infoFile missing')
  if (!info) throw new Error('本地 HTTP API 未启动，终止后续测试')
  const base = info.url
  const token = info.token

  // 1. 安全边界测试
  const health = await httpCall(base, null, 'GET', '/v1/health')
  check('GET /v1/health 无需令牌可访问且不泄露令牌', health.status === 200 && health.json?.ok === true && !health.text.includes(token))

  const noAuth = await httpCall(base, null, 'GET', '/v1/reference/models')
  check('未携带令牌访问受保护接口返回 401', noAuth.status === 401)
  const badAuth = await httpCall(base, 'wrong-token-value-123456789012345678901234', 'GET', '/v1/reference/models')
  check('携带错误令牌返回 401', badAuth.status === 401)
  const originBlocked = await httpCall(base, token, 'GET', '/v1/reference/models', undefined, { Origin: 'https://evil.example' })
  check('携带浏览器 Origin 头即使令牌正确也拒绝（防网页偷调）', originBlocked.status === 403, `status=${originBlocked.status}`)
  const optionsBlocked = await httpCall(base, token, 'OPTIONS', '/v1/detect')
  check('OPTIONS 预检请求返回 403（不开放 CORS）', optionsBlocked.status === 403)
  const badCt = await fetch(`${base}/v1/analyze`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'text/plain' }, body: '{}' })
  check('非 application/json 请求体返回 415', badCt.status === 415)
  check('HTTP 响应不含 Access-Control-Allow-Origin 跨域放行头', !health.headers.get('access-control-allow-origin'))
  check('令牌文件保存在隔离用户数据目录而非代码目录', infoFile.startsWith(userData))

  // 2. 功能接口测试
  const refList = await httpCall(base, token, 'GET', '/v1/reference/models')
  check('GET /v1/reference/models 返回内置 90 个参考型号', refList.status === 200 && refList.json?.count === 90)

  const sampleCounts = [310, 293, 303]
  const analyzeRes = await httpCall(base, token, 'POST', '/v1/analyze', {
    outputs: sampleCounts.map((n, i) => ({ text: fixture[i].numbers.slice(0, n).join(', '), expected_count: n })),
  })
  check('POST /v1/analyze 本地离线打分命中夹具型号', analyzeRes.status === 200 && (analyzeRes.json?.predictionName === TARGET_MODEL || analyzeRes.json?.topCandidates?.[0]?.displayName === TARGET_MODEL), analyzeRes.json?.predictionName)

  const listRes = await httpCall(base, token, 'POST', '/v1/models', { baseUrl: mockBase, apiKey: DIRECT_KEY })
  check('POST /v1/models 拉取模型列表成功且响应不含 Key', listRes.status === 200 && listRes.json?.count === 2 && !listRes.text.includes(DIRECT_KEY), `count=${listRes.json?.count}`)

  const errModels = await httpCall(base, token, 'POST', '/v1/models', { baseUrl: mockErrBase, apiKey: DIRECT_KEY })
  check('上游 401 回显 Key 时接口返回错误已脱敏（不含明文 Key）', errModels.status >= 400 && !errModels.text.includes(DIRECT_KEY), errModels.text.slice(0, 120))

  // 3. 异步与同步等待检测
  const asyncStart = await httpCall(base, token, 'POST', '/v1/detect', { baseUrl: mockBase, apiKey: DIRECT_KEY, model: 'mock-model-a', format: 'openai' })
  check('POST /v1/detect 异步提交返回 202 和 taskId', asyncStart.status === 202 && Boolean(asyncStart.json?.taskId), `status=${asyncStart.status}`)
  const taskId = asyncStart.json?.taskId || 'missing'
  const polled = await httpCall(base, token, 'GET', `/v1/tasks/${encodeURIComponent(taskId)}?wait_ms=90000`)
  check('异步任务轮询完成且命中夹具型号、响应不含 Key', polled.status === 200 && polled.json?.status === 'completed' && !polled.text.includes(DIRECT_KEY) && (polled.json?.result?.analysis?.predictionName === TARGET_MODEL || polled.json?.result?.analysis?.topCandidates?.[0]?.displayName === TARGET_MODEL), `status=${polled.json?.status}`)

  serverHits.lastAuth = null
  const syncDetect = await httpCall(base, token, 'POST', '/v1/detect?wait_ms=90000', { baseUrl: mockBase, apiKey: DIRECT_KEY, model: 'mock-model-a', format: 'openai' })
  check('POST /v1/detect?wait_ms= 同步等待完成且密钥已发往目标接口', syncDetect.status === 200 && syncDetect.json?.status === 'completed' && serverHits.lastAuth === `Bearer ${DIRECT_KEY}` && !syncDetect.text.includes(DIRECT_KEY))

  const errDetect = await httpCall(base, token, 'POST', '/v1/detect?wait_ms=60000', { baseUrl: mockErrBase, apiKey: DIRECT_KEY, model: 'mock-model-a', format: 'openai' })
  check('检测上游鉴权失败时任务标记 failed 且错误信息不含 Key', errDetect.json?.status === 'failed' && !errDetect.text.includes(DIRECT_KEY), errDetect.text.slice(0, 160))

  // 3.5 其余三种协议（Responses / Anthropic Messages / Gemini）流式检测与各自鉴权头透传
  for (const [fmt, baseUrl, assertHeaders] of [
    ['responses', mockBase, h => h.auth === `Bearer ${DIRECT_KEY}`],
    ['anthropic', mockBase, h => h.xApiKey === DIRECT_KEY && h.anthropicVersion === '2023-06-01'],
    ['gemini', mockBase.replace(/\/v1$/, '/v1beta'), h => h.xGoogKey === DIRECT_KEY],
  ]) {
    const r = await httpCall(base, token, 'POST', '/v1/detect?wait_ms=90000', { baseUrl, apiKey: DIRECT_KEY, model: 'mock-model-a', format: fmt })
    const hit = serverHits.protocols[fmt]
    check(`协议 ${fmt} 流式自动检测完成、鉴权头正确且响应无 Key`, r.json?.status === 'completed' && r.json?.result?.analysis?.topCandidates?.[0]?.displayName === TARGET_MODEL && Boolean(hit && assertHeaders(hit)) && !r.text.includes(DIRECT_KEY), `status=${r.json?.status}`)
  }

  // 4. 非敏感配置档案：绝不落盘 Key
  const saveProf = await httpCall(base, token, 'POST', '/v1/profiles', {
    name: 'http-prof-1', baseUrl: mockBase, model: 'mock-model-a', format: 'openai', apiKey: PROFILE_KEY, customHeaders: { 'X-Custom-Tag': 'profile-header' },
  })
  const profFile = path.join(userData, 'api-profiles.json')
  const profOnDisk = fs.existsSync(profFile) ? fs.readFileSync(profFile, 'utf8') : ''
  check('保存档案时忽略 apiKey、返回 apiKeyStored=false', saveProf.status === 200 && saveProf.json?.apiKeyStored === false)
  check('磁盘 api-profiles.json 不含任何明文 Key 或密钥请求头', profOnDisk.length > 0 && !profOnDisk.includes(PROFILE_KEY) && !/authorization/i.test(profOnDisk) && !profOnDisk.includes('"apiKey"'))

  const badHeaderProf = await httpCall(base, token, 'POST', '/v1/profiles', { name: 'bad', baseUrl: mockBase, model: 'mock-model-a', customHeaders: { Authorization: `Bearer ${PROFILE_KEY}` } })
  check('尝试用 customHeaders 偷存 Authorization 被拒绝（400）', badHeaderProf.status === 400)

  serverHits.lastAuth = null
  serverHits.lastCustomHeader = null
  const detectByProf = await httpCall(base, token, 'POST', '/v1/detect?wait_ms=90000', { profile: 'http-prof-1', apiKey: PROFILE_KEY })
  check('按档案名 + 当次 Key 完成检测且自定义请求头透传正常', detectByProf.json?.status === 'completed' && serverHits.lastAuth === `Bearer ${PROFILE_KEY}` && serverHits.lastCustomHeader === 'profile-header' && !detectByProf.text.includes(PROFILE_KEY))

  // 5. 桌面已存预设：读取脱敏、代跑不泄露 Key
  const deskList = await httpCall(base, token, 'GET', '/v1/desktop-profiles')
  const foundDesk = (deskList.json?.profiles || []).find(p => p.id === 'preset-test-1')
  check('GET /v1/desktop-profiles 能读到桌面预设但 Key 已脱敏', deskList.status === 200 && foundDesk && foundDesk.hasApiKey === true && !('apiKey' in foundDesk) && !deskList.text.includes(DESKTOP_KEY))

  serverHits.lastAuth = null
  serverHits.lastCustomHeader = null
  const detectByDesk = await httpCall(base, token, 'POST', '/v1/detect?wait_ms=90000', { desktopProfileId: 'preset-test-1' })
  check('用 desktopProfileId 调用时内部复用桌面预设 Key 完成检测', detectByDesk.json?.status === 'completed' && serverHits.lastAuth === `Bearer ${DESKTOP_KEY}` && serverHits.lastCustomHeader === 'desktop-preset-tag')
  check('desktopProfileId 检测结果里绝不出现桌面预设 Key', !detectByDesk.text.includes(DESKTOP_KEY))

  // 6. 界面「Agent 接入」入口与令牌复制查看
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
  await page.getByRole('button', { name: 'Agent 接入', exact: true }).click()
  const agentDialog = page.getByRole('dialog').filter({ hasText: 'Agent 接入（MCP / 本地 API）' })
  await agentDialog.waitFor({ state: 'visible', timeout: 5000 })
  const mcpText = (await agentDialog.getByTestId('mcp-config-json').textContent()) || ''
  let mcpParsed = null
  try { mcpParsed = JSON.parse(mcpText) } catch { /* ignore */ }
  check('页脚打开 Agent 接入弹窗并显示有效 MCP JSON 配置', Boolean(mcpParsed?.mcpServers?.dubias?.command && mcpParsed.mcpServers.dubias.args?.length))
  const maskedTokenText = (await agentDialog.getByTestId('agent-token-value').textContent()) || ''
  check('令牌默认掩码显示不直接露明文', !maskedTokenText.includes(token) && maskedTokenText.includes('•'))
  await agentDialog.getByRole('button', { name: '显示', exact: true }).click()
  const shownTokenText = (await agentDialog.getByTestId('agent-token-value').textContent()) || ''
  check('点击显示后展示正确令牌', shownTokenText.trim() === token)
  await page.keyboard.press('Escape')
  await agentDialog.waitFor({ state: 'hidden', timeout: 5000 })

  // 7. stdio MCP 测试（方式 A：纯 Node 启动 MCP，覆盖全部工具与转发）
  const mcpEnv = { ...process.env, DUBIAS_USER_DATA: mcpStore, DUBIAS_API_URL: base, DUBIAS_API_TOKEN: token }
  delete mcpEnv.ELECTRON_RUN_AS_NODE
  const mcp = new McpStdioClient(process.execPath, [mcpScriptPath], { env: mcpEnv, cwd: root })

  const initRes = await mcp.request('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test-harness', version: '1.0' } })
  check('MCP initialize 握手成功且返回 serverInfo', initRes.result?.serverInfo?.name === 'dubias-desktop-mcp', initRes.result?.protocolVersion)
  mcp.notify('notifications/initialized')
  const pingRes = await mcp.request('ping', {})
  check('MCP ping 正常响应', pingRes.result && !pingRes.error)

  const toolsList = await mcp.request('tools/list')
  const toolNames = (toolsList.result?.tools || []).map(t => t.name)
  check('MCP tools/list 返回全部 7 个工具且均带 inputSchema', toolNames.length === 7 && (toolsList.result?.tools || []).every(t => t.inputSchema && typeof t.description === 'string'), toolNames.join(','))

  const mAnalyze = await mcp.callTool('dubias_analyze_replies', {
    outputs: sampleCounts.map((n, i) => ({ text: fixture[i].numbers.slice(0, n).join(', '), expected_count: n })),
  })
  check('MCP 工具 dubias_analyze_replies 离线打分命中目标型号', mAnalyze.result?.isError === false && mAnalyze.result?.structuredContent?.topCandidates?.[0]?.displayName === TARGET_MODEL)

  const mRef = await mcp.callTool('dubias_list_reference_models', { filter: 'qwen3.8' })
  check('MCP 工具 dubias_list_reference_models 支持关键字过滤', mRef.result?.isError === false && mRef.result?.structuredContent?.count >= 1)

  const mDetect = await mcp.callTool('dubias_detect_model', { baseUrl: mockBase, model: 'mock-model-a', apiKey: DIRECT_KEY, format: 'openai' })
  const mDetectRaw = JSON.stringify(mDetect)
  check('MCP 工具 dubias_detect_model 实时检测成功且响应不含 Key', mDetect.result?.isError === false && mDetect.result?.structuredContent?.analysis?.topCandidates?.[0]?.displayName === TARGET_MODEL && !mDetectRaw.includes(DIRECT_KEY))

  const mSave = await mcp.callTool('dubias_save_profile', { name: 'mcp-prof-1', baseUrl: mockBase, model: 'mock-model-a', apiKey: PROFILE_KEY })
  const mcpProfDisk = fs.readFileSync(path.join(mcpStore, 'api-profiles.json'), 'utf8')
  check('MCP 保存档案不落盘 API Key（磁盘文件无假 Key、无 apiKey 字段）', mSave.result?.structuredContent?.apiKeyStored === false && !mcpProfDisk.includes(PROFILE_KEY) && !mcpProfDisk.includes('"apiKey"'))

  const mDetectByProf = await mcp.callTool('dubias_detect_model', { profile: 'mcp-prof-1', apiKey: PROFILE_KEY })
  check('MCP 按非敏感档案 + 当次 Key 完成检测', mDetectByProf.result?.isError === false && mDetectByProf.result?.structuredContent?.analysis?.topCandidates?.[0]?.displayName === TARGET_MODEL && !JSON.stringify(mDetectByProf).includes(PROFILE_KEY))

  const mListModels = await mcp.callTool('dubias_list_models', { baseUrl: mockBase, apiKey: DIRECT_KEY })
  check('MCP 工具 dubias_list_models 正常返回模型列表', mListModels.result?.isError === false && mListModels.result?.structuredContent?.count === 2)

  const mDetectDesk = await mcp.callTool('dubias_detect_model', { desktopProfileId: 'preset-test-1' })
  check('MCP 用 desktopProfileId 借用桌面预设代跑成功且 Key 全程不进 MCP 输出', mDetectDesk.result?.isError === false && mDetectDesk.result?.structuredContent?.analysis?.topCandidates?.[0]?.displayName === TARGET_MODEL && !JSON.stringify(mDetectDesk).includes(DESKTOP_KEY))

  const mBad = await mcp.callTool('dubias_detect_model', { model: '' })
  check('MCP 参数错误按规范返回 isError=true 而不是进程崩溃', mBad.result?.isError === true)

  const mDelete = await mcp.callTool('dubias_delete_profile', { name: 'mcp-prof-1' })
  check('MCP 删除档案正常生效', mDelete.result?.isError === false && mDelete.result?.structuredContent?.deleted === true)

  const mcpExitCode = await mcp.close()
  check('MCP stdin 关闭后进程干净退出（退出码 0）', mcpExitCode === 0, `code=${mcpExitCode}, stderr=${mcp.stderr.slice(0, 200)}`)

  // 8. stdio MCP 方式 B：无 Node 环境下用随包运行时（ELECTRON_RUN_AS_NODE=1）启动，验证安装目录普通文件路径可直接 require
  const runAsNodeEnv = { ...mcpEnv, ELECTRON_RUN_AS_NODE: '1' }
  if (packagedExe) {
    const dataDir = path.join(path.dirname(resolvedExe), 'resources', 'agent', 'data')
    runAsNodeEnv.DUBIAS_DATA_DIR = dataDir
  }
  const mcpRuntime = new McpStdioClient(mcpRuntimeExe, [mcpScriptPath], { env: runAsNodeEnv, cwd: path.dirname(mcpScriptPath) })
  const rtInit = await mcpRuntime.request('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'rt', version: '1' } }, 30000)
  const rtAnalyze = await mcpRuntime.callTool('dubias_analyze_replies', {
    outputs: sampleCounts.map((n, i) => ({ text: fixture[i].numbers.slice(0, n).join(', '), expected_count: n })),
  }, 30000)
  check('无 Node 模式（ELECTRON_RUN_AS_NODE=1）下 MCP 握手与离线打分均正常', rtInit.result?.serverInfo?.name === 'dubias-desktop-mcp' && rtAnalyze.result?.structuredContent?.topCandidates?.[0]?.displayName === TARGET_MODEL, mcpRuntime.stderr.slice(0, 200))
  await mcpRuntime.close()

  // 9. 源码与构建产物密钥残留审计（测试使用的金丝雀假 Key 绝不允许出现在产品代码和打包文件里）
  const filesToScan = [
    path.join(root, 'agent', 'core.ts'),
    path.join(root, 'agent', 'http.ts'),
    path.join(root, 'agent', 'mcp.ts'),
    path.join(root, 'agent', 'index.ts'),
    path.join(root, 'agent', 'build.ts'),
    path.join(root, 'electron', 'main.cjs'),
    path.join(root, 'electron', 'preload.cjs'),
    path.join(root, 'electron', 'agent-api.cjs'),
    path.join(root, 'electron', 'mcp-server.cjs'),
    path.join(root, 'package.json'),
  ]
  let sourceLeaks = 0
  for (const f of filesToScan) {
    const content = fs.readFileSync(f, 'utf8')
    for (const canary of ALL_CANARIES) if (content.includes(canary)) sourceLeaks++
  }
  check('源码与 agent 打包脚本产物中零测试密钥残留', sourceLeaks === 0, `hits=${sourceLeaks}`)

  if (packagedExe) {
    const resourcesDir = path.join(path.dirname(resolvedExe), 'resources')
    const asarBuf = fs.readFileSync(path.join(resourcesDir, 'app.asar'))
    const bundleBuf = fs.readFileSync(path.join(resourcesDir, 'agent', 'agent-api.cjs'))
    let asarHits = 0
    for (const canary of ALL_CANARIES) {
      const needle = Buffer.from(canary, 'utf8')
      if (asarBuf.includes(needle)) asarHits++
      if (bundleBuf.includes(needle)) asarHits++
    }
    check('打包 app.asar 与 resources/agent 引擎包中零密钥残留', asarHits === 0, `hits=${asarHits}`)
    check('打包目录包含随附 MCP 独立运行文件与本地指纹库', fs.existsSync(path.join(resourcesDir, 'agent', 'mcp-server.cjs')) && fs.existsSync(path.join(resourcesDir, 'agent', 'data', 'manifest.json')))
  }

  const pageErrorsCheck = await page.evaluate(() => document.querySelectorAll('body').length === 1)
  check('界面在测试全程仍可正常交互', pageErrorsCheck)
} catch (error) {
  check('测试流程未抛未捕获异常', false, error instanceof Error ? error.stack || error.message : String(error))
} finally {
  if (app) await app.close().catch(() => {})
  for (const child of mcpChildren) { try { if (!child.killed) child.kill('SIGKILL') } catch { /* ignore */ } }
  mock.closeAllConnections?.()
  mock.close()
  for (const dir of [userData, mcpStore]) {
    try { fs.rmSync(dir, { recursive: true, force: true }) } catch { /* ignore */ }
  }
}

console.log(`\n${passed + failed} 项中通过 ${passed} 项${failed ? `，失败 ${failed} 项` : ''}`)
process.exit(failed > 0 ? 1 : 0)
