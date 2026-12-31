// 端到端冒烟测试：驱动真实的 Electron 窗口，覆盖首次使用须知、手动检测、API 模式（本地模拟接口）、
// 深色主题与样本库。运行：node tests/smoke.mjs
// 说明：--no-sandbox 仅用于在受限的 CI / 沙箱环境中启动测试实例；正常安装版由系统沙箱保护。
import { _electron as electron } from 'playwright-core'
import http from 'node:http'
import os from 'node:os'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(path.join(root, 'web', 'package.json'))
const { decompress } = require('fzstd')
const pkgVersion = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version
const dataManifest = JSON.parse(fs.readFileSync(path.join(root, 'web', 'public', 'data', 'manifest.json'), 'utf8'))
const bankParts = dataManifest['bank_index.json'].parts.map((p) => fs.readFileSync(path.join(root, 'web', 'public', 'data', 'chunks', p)))
const bankIndex = JSON.parse(new TextDecoder().decode(decompress(Buffer.concat(bankParts))))
const MODEL_COUNT = bankIndex.models.length
const outDir = path.join(root, 'tests', 'output')
// 每次运行使用全新的用户数据目录（放在系统临时目录，避免浏览器缓存残留进仓库目录），确保“首次启动”状态可重复。
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'dubias-smoke-'))
fs.mkdirSync(outDir, { recursive: true })

const fixture = JSON.parse(fs.readFileSync(path.join(root, 'tests', 'fixtures', 'replies.json'), 'utf8'))
const MODEL = 'qwen3.8-max-0902'
const replies = fixture[MODEL]
if (!replies?.length) throw new Error('缺少测试夹具 replies.json')

const summary = []
function check(name, ok, detail = '') {
  summary.push({ name, ok })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`)
}

// ---------- 本地模拟接口：列出模型 + 流式返回夹具回答 ----------
const serverHits = { models: 0, completions: 0, lastHeaders: null, modelsHeaders: null }
let crossPort = 0
const mock = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/v1/models') {
    serverHits.models++
    serverHits.modelsHeaders = req.headers
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ object: 'list', data: [{ id: 'mock-model-a' }, { id: 'mock-model-b' }] }))
    return
  }
  if (req.method === 'GET' && req.url === '/v1/redirect-models') {
    res.writeHead(307, { location: '/v1/models' })
    res.end()
    return
  }
  if (req.method === 'GET' && req.url === '/v1/redirect-cross') {
    res.writeHead(307, { location: `http://127.0.0.1:${crossPort}/target` })
    res.end()
    return
  }
  if (req.method === 'POST' && req.url === '/v1/chat/completions') {
    serverHits.completions++
    serverHits.lastHeaders = req.headers
    let raw = ''
    req.on('data', (c) => (raw += c))
    req.on('end', () => {
      const body = JSON.parse(raw)
      const prompt = body.messages?.map((m) => m.content).join('\n') ?? ''
      const numbers = (prompt.match(/\d+/g) ?? []).map(Number)
      const count = numbers.find((n) => n >= 285 && n <= 340) ?? 300
      const source = replies[(serverHits.completions - 1) % replies.length].numbers
      const answer = source.slice(0, count).join(', ')
      const chunks = answer.match(/[\s\S]{1,220}/g) ?? []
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
      }, 25)
    })
    return
  }
  res.writeHead(404, { 'content-type': 'application/json' })
  res.end(JSON.stringify({ error: { message: 'not found' } }))
})
await new Promise((resolve) => mock.listen(0, '127.0.0.1', resolve))
const port = mock.address().port

const crossHits = { count: 0, lastHeaders: null }
const crossServer = http.createServer((req, res) => {
  crossHits.count++
  crossHits.lastHeaders = req.headers
  res.writeHead(200, { 'content-type': 'application/json' })
  res.end(JSON.stringify({ object: 'list', data: [{ id: 'cross-model' }] }))
})
await new Promise((resolve) => crossServer.listen(0, '127.0.0.1', resolve))
crossPort = crossServer.address().port

// 找一个当前未占用的本机端口，用于触发确定的“连接被拒绝”错误。
const probeServer = http.createServer()
await new Promise((resolve) => probeServer.listen(0, '127.0.0.1', resolve))
const closedPort = probeServer.address().port
await new Promise((resolve) => probeServer.close(resolve))

// 截图在无 GPU 的受限环境中偶尔超时；截图失败只告警，不影响功能判定。
async function shot(name) {
  try {
    await page.screenshot({ path: path.join(outDir, name), timeout: 20000 })
  } catch {
    console.log(`WARN  截图超时（不影响功能判定）：${name}`)
  }
}

// ---------- 启动应用 ----------
const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
env.DUBIAS_USER_DATA = userData
env.DUBIAS_DISABLE_GPU = '1'

// 默认启动源码目录；设置 DUBIAS_EXE=release/win-unpacked/Dubias.exe 可对打包后的成品执行同一套测试。
const packagedExe = process.env.DUBIAS_EXE
const launchOptions = packagedExe
  ? { executablePath: path.resolve(root, packagedExe), args: ['--no-sandbox'], cwd: root, env }
  : { args: ['--no-sandbox', '.'], cwd: root, env }
const problems = []
async function launchApp() {
  const instance = await electron.launch(launchOptions)
  const win = await instance.firstWindow()
  win.on('console', (msg) => {
    if (msg.type() !== 'error') return
    const text = msg.text()
    if (/GL Driver Message|GPU stall|Failed to load resource.*favicon/.test(text)) return
    problems.push(`console.error: ${text}`)
  })
  win.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`))
  return { instance, win }
}
let { instance: app, win: page } = await launchApp()

try {
  await page.waitForLoadState('domcontentloaded')

  // 1. 首次启动：使用须知（冷启动可能较慢，最多等待 20 秒）
  const notice = page.getByRole('dialog', { name: '使用须知' })
  const noticeShown = await notice.waitFor({ state: 'visible', timeout: 20000 }).then(() => true).catch(() => false)
  check('首次启动显示《使用须知》', noticeShown)
  await shot('01-first-run.png')
  await page.getByRole('button', { name: '我已理解以上三点，继续使用' }).click()
  await notice.waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {})
  check('确认后使用须知关闭', !(await notice.isVisible().catch(() => false)))

  // 1.1 新手指引：确认须知后自动出现一次，三步大白话说明；点「开始使用」关闭
  const guide = page.getByRole('dialog', { name: '新手指引' })
  const guideShown = await guide.waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)
  check('确认须知后自动展示《新手指引》', guideShown)
  const guideText = guideShown ? await guide.innerText() : ''
  check('新手指引含三步说明与大白话解释', ['它能帮你做什么', '两种用法', '怎么看结果', '置信度', '参考库'].every(s => guideText.includes(s)) && guideText.includes('开始使用'))
  // 等待使用须知的退场动画结束再截图，避免两张弹窗叠在过渡帧里。
  await page.waitForTimeout(800)
  await shot('01b-guide.png')
  await page.getByRole('button', { name: '开始使用' }).click()
  await guide.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {})
  check('点击“开始使用”后新手指引关闭', !(await guide.isVisible().catch(() => false)))

  // 2. 主界面基本元素
  await page.locator('#sample-panel-0').waitFor({ timeout: 15000 })
  check('首屏渲染出三张样本卡片', (await page.locator('article[id^="sample-panel-"]').count()) === 3)
  check('标题为“模型指纹检测”', (await page.locator('h1').first().innerText()).includes('模型指纹检测'))
  check('品牌副标题为桌面版', await page.locator('text=模型检测 · 桌面版').first().isVisible())
  const navText = (await page.locator('nav.fp-nav').innerText()).replace(/\s+/g, ' ')
  check('主导航仅保留“检测 / 样本库”', navText.trim() === '检测 样本库', navText)
  const bodyText = await page.locator('body').innerText()
  check('已移除 CLI 推广横幅', !bodyText.includes('CLI 版本') && !bodyText.includes('bunx'))
  check('已移除赞助与 Star 入口', !/ISIF|点个 Star|欢迎点个/.test(bodyText))
  check('页脚含桌面说明与关于入口', bodyText.includes('关于 Dubias 桌面版') && bodyText.includes(`v${pkgVersion}`))
  const manualHowto = await page.locator('.fp-howto').innerText()
  check('手动模式显示“怎么用”大白话操作提示', manualHowto.includes('怎么用') && manualHowto.includes('复制') && manualHowto.includes('验证'), manualHowto.slice(0, 60))
  await shot('02-home-light.png')

  // 2.0 顶栏“新手指引”按钮可随时重新打开指引
  await page.getByRole('button', { name: '新手指引' }).click()
  const reopened = await guide.waitFor({ state: 'visible', timeout: 4000 }).then(() => true).catch(() => false)
  check('顶栏“新手指引”按钮可重新打开指引', reopened)
  await page.getByRole('button', { name: '开始使用' }).click()
  await guide.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {})
  await page.waitForTimeout(300)

  // 2.1 一键复制提示词应真正写入系统剪贴板（验证会话权限放行 clipboard-sanitized-write）
  await app.evaluate(({ BrowserWindow, clipboard }) => {
    const win = BrowserWindow.getAllWindows()[0]
    win.show()
    win.focus()
    clipboard.clear()
  })
  await page.waitForTimeout(400)
  await page.locator('#sample-panel-0').getByRole('button', { name: '复制' }).click()
  await page.waitForTimeout(500)
  const clip = await app.evaluate(({ clipboard }) => clipboard.readText())
  check('复制提示词写入系统剪贴板', clip.length > 40 && clip.includes('355'), `${clip.length} 个字符`)

  // 2.2 自绘窗口控制按钮：位于顶栏内部（与页面同一层），点击可最小化 / 最大化 / 还原
  check('窗口控制按钮位于顶栏内部（自绘，非系统覆盖层）', (await page.locator('.fp-topbar .fp-window-controls .fp-window-control').count()) === 3)
  const windowState = () => app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows()[0]
    return { maximized: win.isMaximized(), minimized: win.isMinimized() }
  })
  await page.getByRole('button', { name: '最大化', exact: true }).click()
  await page.waitForTimeout(800)
  const afterMaximize = await windowState()
  check('点击最大化：窗口最大化且按钮变为“向下还原”', afterMaximize.maximized && (await page.getByRole('button', { name: '向下还原' }).count()) === 1)
  await page.getByRole('button', { name: '向下还原' }).click()
  await page.waitForTimeout(700)
  const afterRestore = await windowState()
  check('点击向下还原：窗口恢复且按钮回到“最大化”', !afterRestore.maximized && (await page.getByRole('button', { name: '最大化', exact: true }).count()) === 1)
  await page.getByRole('button', { name: '最小化' }).click()
  await page.waitForTimeout(700)
  check('点击最小化：窗口最小化', (await windowState()).minimized)
  await app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows()[0]
    win.restore()
    win.focus()
  })
  await page.waitForTimeout(900)

  // 2.3 悬停顶栏“主题”按钮：提示气泡与窗口控制按钮在空间上重叠时，气泡应位于按钮之上（不再被系统层遮挡）
  const measureLayering = () => page.evaluate(() => {
    const tip = [...document.querySelectorAll('div[role="presentation"]')].find(el => /切换主题/.test(el.textContent || ''))
    const controls = document.querySelector('.fp-window-controls')?.getBoundingClientRect()
    if (!tip || !controls) return null
    const t = tip.getBoundingClientRect()
    const x = Math.min(t.right, controls.right) - 8
    const y = Math.min(t.bottom, controls.bottom) - 3
    const hit = document.elementFromPoint(x, y)
    const overlapped = x > Math.max(t.left, controls.left) && y > Math.max(t.top, controls.top)
    return { overlapped, onTop: Boolean(hit && tip.contains(hit)), tipRect: [Math.round(t.left), Math.round(t.top), Math.round(t.right), Math.round(t.bottom)], controlsLeft: Math.round(controls.left) }
  })
  // 窗口最小化恢复后指针事件偶尔延迟，重试悬停并等待气泡真正出现后再测量。
  let layering = null
  for (let attempt = 0; attempt < 5; attempt++) {
    await page.getByRole('button', { name: /切换主题/ }).hover()
    await page.waitForTimeout(700)
    layering = await measureLayering()
    if (layering && layering.overlapped && layering.onTop) break
  }
  check('悬停提示气泡可浮在窗口控制按钮之上', Boolean(layering && layering.overlapped && layering.onTop), JSON.stringify(layering))
  await page.mouse.move(240, 320)
  await page.waitForTimeout(250)

  // 3. 手动检测：按页面题目数量填充夹具回答
  for (let i = 0; i < 3; i++) {
    const card = page.locator(`#sample-panel-${i}`)
    const prompt = await card.innerText()
    const count = (prompt.match(/\d+/g) ?? []).map(Number).find((n) => n >= 285 && n <= 340)
    if (!count) throw new Error(`第 ${i + 1} 题未能解析出题目数量`)
    const answer = replies[i % replies.length].numbers.slice(0, count).join(', ')
    await card.locator('textarea').fill(answer)
    await page.waitForTimeout(150)
    const cardText = await card.innerText()
    check(`样本 ${i + 1} 解析出 ${count} 个数字`, cardText.includes(`${count} 个数字`) && cardText.includes('已填'), cardText.split('\n').slice(-1).join(' '))
  }
  const verifyButton = page.getByRole('button', { name: '验证', exact: true })
  check('三条回答就绪后“验证”按钮可用', await verifyButton.isEnabled())
  await verifyButton.click()
  await page.locator('.fp-custom-result-list').first().waitFor({ timeout: 60000 })
  await page.waitForTimeout(1200)
  const resultText = await page.locator('.fp-custom-result-list').first().innerText()
  check('手动检测给出排名且首选为夹具来源模型', resultText.includes(MODEL), resultText.replace(/\s+/g, ' ').slice(0, 140))
  const plainReading = await page.locator('.fp-plain-reading').innerText().catch(() => '')
  check('结果面板给出大白话解读并点名最接近型号', plainReading.includes('大白话') && plainReading.includes(MODEL), plainReading.slice(0, 60))
  // 等置信度数字与指纹色图的入场动画结束再截图。
  await page.waitForTimeout(2200)
  await shot('03-manual-result.png')

  // 4. API 模式：本地模拟接口，验证主进程网络桥（GET /models + SSE 流式取样 + 自动验证）
  await page.getByRole('button', { name: '重新检测' }).click()
  await page.waitForTimeout(400)
  await page.getByRole('button', { name: 'API', exact: true }).click()
  await page.locator('#api-base-url').waitFor()
  const apiHowto = await page.locator('.fp-howto').innerText()
  check('API 模式显示对应的大白话操作提示', apiHowto.includes('怎么用') && apiHowto.includes('开始取样'), apiHowto.slice(0, 60))

  // 4.0 初始配置保持中立：空白“默认配置”，不预填任何服务商的接口地址。
  const starterName = await page.getByRole('button', { name: '选择配置' }).innerText().catch(() => '')
  check(
    '初始配置为空白“默认配置”，不预置任何服务商',
    (await page.locator('#api-base-url').inputValue()) === ''
      && (await page.locator('#api-base-url').getAttribute('placeholder')) === 'https://api.example.com/v1'
      && starterName.includes('默认配置')
      && !(await page.locator('body').innerText()).includes('OpenRouter'),
    `name=${starterName.trim()}`,
  )

  // 4.0 API 配置默认只露出三项必填，其余收进“高级设置”
  const advanced = page.getByRole('button', { name: /高级设置/ })
  check('API 配置默认收起高级设置', (await advanced.getAttribute('aria-expanded')) === 'false' && !(await page.getByText('分词器探测').first().isVisible().catch(() => false)))
  await advanced.click()
  await page.waitForTimeout(500)
  check('高级设置可展开并显示协议与开关', (await advanced.getAttribute('aria-expanded')) === 'true' && (await page.getByText('分词器探测').first().isVisible()))
  check('接口协议附带大白话提示', await page.getByText('不知道选哪个就保持默认').first().isVisible().catch(() => false))
  await advanced.click()
  await page.waitForTimeout(500)
  check('高级设置可再次收起', (await advanced.getAttribute('aria-expanded')) === 'false')

  await page.locator('#api-base-url').fill(`http://127.0.0.1:${port}/v1`)
  await page.locator('#api-key').fill('test-only-fake-smoke-key-0004')
  await page.getByRole('button', { name: '获取模型列表' }).click()
  await page.locator('text=已获取 2 个模型').first().waitFor({ timeout: 15000 })
  const option = page.getByRole('option', { name: 'mock-model-a' })
  if (await option.count()) await option.first().click()
  else await page.locator('#api-model').fill('mock-model-a')
  await page.waitForTimeout(300)
  check('主进程网络桥：GET /v1/models 拉取模型列表并可选择', serverHits.models === 1 && (await page.locator('#api-model').inputValue()) === 'mock-model-a', `models=${serverHits.models}, model=${await page.locator('#api-model').inputValue()}`)
  await shot('04-api-config.png')
  await page.getByRole('button', { name: '开始取样' }).click()
  await page.locator('.fp-custom-result-list').first().waitFor({ timeout: 90000 })
  await page.waitForTimeout(800)
  const apiResult = await page.locator('.fp-custom-result-list').first().innerText()
  check('主进程网络桥：3 次流式 SSE 请求均到达模拟接口', serverHits.completions === 3, `completions=${serverHits.completions}`)
  check('流式解析 + 自动验证得出排名', apiResult.includes(MODEL), apiResult.replace(/\s+/g, ' ').slice(0, 140))
  check('请求携带 Authorization 头', /^Bearer test-only-fake-smoke-key-0004$/.test(serverHits.lastHeaders?.authorization ?? ''))
  await shot('05-api-result.png')

  // 4.5 网络桥排障与安全跳转：错误详情透传、同源跳转跟随、跨源跳转防密钥泄露、Request 输入兼容
  const bridgeChecks = await page.evaluate(async (originBase) => {
    const out = {}
    try {
      const r = await window.fetch(`${originBase}/v1/redirect-models`, { redirect: 'error', headers: { Authorization: 'Bearer redirect-header' } })
      out.sameOriginStatus = r.status
      out.sameOriginBody = await r.text()
    } catch (e) {
      out.sameOriginError = String(e?.message || e)
    }
    try {
      await window.fetch(`${originBase}/v1/redirect-cross`, { redirect: 'error' })
      out.crossErrorBlocked = false
    } catch (e) {
      out.crossErrorBlocked = String(e?.message || e)
    }
    return out
  }, `http://127.0.0.1:${port}`)
  check('同源 307 跳转在网络桥下正常跟随（保留请求头）', bridgeChecks.sameOriginStatus === 200 && (bridgeChecks.sameOriginBody || '').includes('mock-model-a'), JSON.stringify(bridgeChecks.sameOriginStatus || bridgeChecks.sameOriginError))
  check('跨站跳转在 error 策略下拦截并给出中文原因', typeof bridgeChecks.crossErrorBlocked === 'string' && bridgeChecks.crossErrorBlocked.includes('跨站跳转'), String(bridgeChecks.crossErrorBlocked))
  check('跨站跳转被拦截后未向目标站发起任何请求', crossHits.count === 0, `crossHits=${crossHits.count}`)

  const crossAfterError = crossHits.count
  const crossFollow = await page.evaluate(async (originBase) => {
    const r = await window.fetch(`${originBase}/v1/redirect-cross`, { redirect: 'follow', headers: { Authorization: 'Bearer cross-secret', 'x-api-key': 'cross-x-key' } })
    await r.text()
    return r.status
  }, `http://127.0.0.1:${port}`)
  check('跨站跳转在 follow 策略下到达目标且不携带密钥头', crossFollow === 200 && crossHits.count === crossAfterError + 1 && !crossHits.lastHeaders?.authorization && !crossHits.lastHeaders?.['x-api-key'], `status=${crossFollow}, crossCount=${crossHits.count}`)

  const refusedMsg = await page.evaluate(async (u) => {
    try { await window.fetch(u) } catch (e) { return String(e?.message || e) }
    return ''
  }, `http://127.0.0.1:${closedPort}/v1/models`)
  check('连接失败时 fetch 抛出底层网络错误原因而非笼统 Failed to fetch', refusedMsg.includes('ERR_') || refusedMsg.includes('refused') || refusedMsg.includes('connect'), refusedMsg)

  await page.evaluate(async (u) => {
    await window.fetch(new Request(u, { headers: { Authorization: 'Bearer req-header-canary' } })).then(r => r.text())
  }, `http://127.0.0.1:${port}/v1/models`)
  check('传入 Request 实例时请求头经网络桥正确携带', serverHits.modelsHeaders?.authorization === 'Bearer req-header-canary', serverHits.modelsHeaders?.authorization ?? '')

  // 界面层：拉取模型失败时显示中文摘要，“查看错误详情”里有底层错误码
  await page.locator('#api-base-url').fill(`http://127.0.0.1:${closedPort}/v1`)
  await page.getByRole('button', { name: /^(获取模型列表|重新获取)$/ }).click()
  await page.locator('#api-model-error').waitFor({ state: 'visible', timeout: 20000 })
  const modelErrText = await page.locator('#api-model-error').innerText()
  check('拉取模型失败显示中文直连提示且无网页代理措辞', modelErrText.includes('无法访问本地接口') && !modelErrText.includes('代理'), modelErrText.slice(0, 60))
  await page.getByRole('button', { name: '查看错误详情' }).click()
  const detailDialog = page.getByRole('dialog', { name: '错误详情' })
  await detailDialog.waitFor({ state: 'visible', timeout: 5000 })
  const detailText = await detailDialog.locator('pre').innerText()
  check('查看错误详情包含具体网络失败原因', /ERR_|refused|connect/i.test(detailText), detailText.trim().slice(0, 80))
  await page.keyboard.press('Escape')
  await detailDialog.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {})
  await page.locator('#api-base-url').fill(`http://127.0.0.1:${port}/v1`)
  await page.waitForTimeout(300)

  // 导出配置保护 API Key：用桩替换系统保存对话框，验证真实导出内容与确认弹窗默认焦点
  await page.evaluate(() => {
    window.__exportText = null
    Object.defineProperty(window, 'showSaveFilePicker', {
      configurable: true,
      writable: true,
      value: async () => ({
        createWritable: async () => ({
          write: async (content) => { window.__exportText = String(content) },
          close: async () => {},
        }),
      }),
    })
  })
  const profileMenuBtn = page.locator('button[aria-label^="打开配置菜单"], button[aria-label^="选择配置"]').first()
  await profileMenuBtn.click()
  await page.getByRole('menuitem', { name: '导出', exact: true }).click()
  const exportDialog = page.getByRole('dialog', { name: '导出配置是否包含 API Key？' })
  await exportDialog.waitFor({ state: 'visible', timeout: 5000 })
  await page.waitForTimeout(200)
  const focusedText = await page.evaluate(() => document.activeElement?.textContent || '')
  check('导出确认弹窗默认焦点在“不含 API Key 导出”', focusedText.includes('不含 API Key 导出'), focusedText)
  await page.getByRole('button', { name: '不含 API Key 导出', exact: true }).click()
  await page.waitForFunction(() => typeof window.__exportText === 'string' && window.__exportText.length > 0, null, { timeout: 8000 })
  const exportedNoKey = JSON.parse(await page.evaluate(() => window.__exportText))
  check('选择不含 API Key 时导出文件 apiKey 为空且其余配置完整', exportedNoKey.apiKey === '' && exportedNoKey.baseUrl.includes('127.0.0.1') && exportedNoKey.model === 'mock-model-a', `apiKey="${exportedNoKey.apiKey}"`)

  await profileMenuBtn.click()
  await page.getByRole('menuitem', { name: '导出', exact: true }).click()
  await exportDialog.waitFor({ state: 'visible', timeout: 5000 })
  await page.evaluate(() => { window.__exportText = null })
  await page.getByRole('button', { name: '包含 API Key 导出', exact: true }).click()
  await page.waitForFunction(() => typeof window.__exportText === 'string' && window.__exportText.length > 0, null, { timeout: 8000 })
  const exportedWithKey = JSON.parse(await page.evaluate(() => window.__exportText))
  check('明确选择包含 API Key 时导出文件保留完整密钥', exportedWithKey.apiKey === 'test-only-fake-smoke-key-0004', `len=${(exportedWithKey.apiKey || '').length}`)

  // 多语言桌面化与繁体分支：繁体新手指引/页脚/窗口按钮用繁体，英文帮助文案不残留 Connection 代理措辞
  async function switchLocaleByStorage(localeId) {
    await page.evaluate(id => localStorage.setItem('fp-locale', id), localeId)
    await page.reload()
    await page.waitForLoadState('domcontentloaded')
    await page.locator('#sample-panel-0').waitFor({ timeout: 20000 })
    await page.waitForTimeout(400)
  }
  await switchLocaleByStorage('zh-Hant')
  await page.getByRole('button', { name: '新手指引' }).first().click()
  const guideHantDialog = page.getByRole('dialog').filter({ hasText: '它能幫你做什麼' })
  await guideHantDialog.waitFor({ state: 'visible', timeout: 5000 })
  const guideHantText = await guideHantDialog.innerText()
  const footerHant = await page.locator('footer').innerText()
  // 弹窗模态下背景处于 aria-hidden，窗口按钮标签直接读 DOM 属性验证。
  const windowGroupLabel = await page.locator('.fp-window-controls').getAttribute('aria-label')
  const windowCloseLabel = await page.locator('.fp-window-control[data-action="close"]').getAttribute('aria-label')
  const hantOk = guideHantText.includes('每個') && !guideHantText.includes('每个') && footerHant.includes('指紋分析完全在本機完成') && windowGroupLabel === '視窗控制' && windowCloseLabel === '關閉視窗'
  check('繁体中文下新手指引、页脚与窗口按钮均为繁体中文', hantOk, JSON.stringify({ windowGroupLabel, windowCloseLabel }))
  await page.keyboard.press('Escape')
  await guideHantDialog.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {})
  await page.waitForTimeout(300)

  await switchLocaleByStorage('en')
  if (!(await page.locator('#api-fetch-models-help').isVisible().catch(() => false))) {
    if (!(await page.locator('#api-base-url').isVisible().catch(() => false))) {
      await page.getByRole('button', { name: 'API', exact: true }).click()
    }
    if (!(await page.locator('#api-fetch-models-help').isVisible().catch(() => false))) {
      await page.getByRole('button', { name: /^(展开 API 配置|Expand API configuration)/ }).click()
    }
  }
  await page.locator('#api-fetch-models-help').waitFor({ state: 'attached', timeout: 10000 })
  const enModelsHelp = (await page.locator('#api-fetch-models-help').textContent()) || ''
  const enKeyHelp = (await page.locator('#api-key-help').textContent()) || ''
  check('英文界面拉取模型与密钥说明已去除 Connection 代理措辞', !enModelsHelp.includes('Connection setting') && enKeyHelp.includes('saved automatically on this computer'), `${enModelsHelp.slice(0, 50)} | ${enKeyHelp.slice(0, 40)}`)

  await switchLocaleByStorage('zh')

  // 5. 深色主题
  await page.getByRole('button', { name: /切换主题/ }).click()
  await page.getByRole('menuitemradio', { name: '深色' }).click()
  await page.waitForTimeout(600)
  check('切换深色主题生效', await page.evaluate(() => document.documentElement.classList.contains('dark')))
  await shot('06-api-result-dark.png')

  // 6. 样本库与模型详情
  await page.getByRole('link', { name: '样本库' }).click()
  await page.locator(`text=共 ${MODEL_COUNT} 个模型`).first().waitFor({ timeout: 20000 })
  check(`样本库加载 ${MODEL_COUNT} 个模型`, true)
  await page.waitForTimeout(800)
  await shot('07-library-dark.png')
  await page.locator('a[href^="#/library/"]:visible').first().click()
  await page.waitForTimeout(2500)
  await shot('08-library-model-dark.png')
  check('模型详情页可打开', page.url().includes('#/library/'), page.url())

  // 7. 切回浅色并回到检测页
  await page.getByRole('button', { name: /切换主题/ }).click()
  await page.getByRole('menuitemradio', { name: '浅色' }).click()
  await page.waitForTimeout(500)
  await page.getByRole('link', { name: '检测' }).click()
  await page.waitForTimeout(1200)
  await shot('09-home-light-again.png')

  check('首阶段全程无页面错误', problems.length === 0, problems.slice(0, 3).join(' | '))

  // 8. 桌面版草稿自动记忆：不点“保存”直接填三项，关闭并用同一用户数据目录重开
  if (!(await page.locator('#api-base-url').isVisible().catch(() => false))) {
    await page.getByRole('button', { name: 'API', exact: true }).click()
  }
  if (!(await page.locator('#api-base-url').isVisible().catch(() => false))) {
    await page.getByRole('button', { name: /^(展开 API 配置|Expand API configuration)/ }).click()
  }
  await page.locator('#api-base-url').waitFor({ state: 'visible', timeout: 10000 })
  const persistBase = `http://127.0.0.1:${port}/v1`
  await page.locator('#api-base-url').fill(persistBase)
  await page.locator('#api-key').fill('test-only-fake-draft-key-0005')
  await page.locator('#api-model').fill('draft-model-xyz')
  await page.waitForTimeout(500)
  const savedProfilesRaw = await page.evaluate(() => localStorage.getItem('fingerpoint-detect-profiles-v1'))
  check('自动记忆草稿不写入已保存预设列表', !(savedProfilesRaw || '').includes('draft-model-xyz'), savedProfilesRaw || 'null')

  await app.close()
  app = null
  const relaunched = await launchApp()
  app = relaunched.instance
  page = relaunched.win
  await page.waitForLoadState('domcontentloaded')
  await page.locator('#sample-panel-0').waitFor({ timeout: 20000 })
  await page.waitForTimeout(600)
  const noticeAgain = await page.getByRole('dialog', { name: '使用须知' }).isVisible().catch(() => false)
  const guideAgain = await page.getByRole('dialog', { name: '新手指引' }).isVisible().catch(() => false)
  check('同一用户数据目录重开不重复弹须知与新手指引', !noticeAgain && !guideAgain)
  if (!(await page.locator('#api-base-url').isVisible().catch(() => false))) {
    await page.getByRole('button', { name: 'API', exact: true }).click()
  }
  if (!(await page.locator('#api-base-url').isVisible().catch(() => false))) {
    await page.getByRole('button', { name: /^(展开 API 配置|Expand API configuration)/ }).click()
  }
  await page.locator('#api-base-url').waitFor({ state: 'visible', timeout: 10000 })
  const restoredDraft = {
    baseUrl: await page.locator('#api-base-url').inputValue(),
    apiKey: await page.locator('#api-key').inputValue(),
    model: await page.locator('#api-model').inputValue(),
  }
  check('重启后未手动保存的接口地址、API Key、模型自动恢复', restoredDraft.baseUrl === persistBase && restoredDraft.apiKey === 'test-only-fake-draft-key-0005' && restoredDraft.model === 'draft-model-xyz', JSON.stringify(restoredDraft))
  check('重启全程无页面错误', problems.length === 0, problems.slice(0, 3).join(' | '))
} catch (error) {
  check('测试流程未中断', false, error.message)
  await shot('error.png').catch(() => {})
} finally {
  if (app) await app.close().catch(() => {})
  mock.close()
  crossServer.close()
  // Windows 下 Electron 退出后部分缓存文件句柄释放略有延迟，使用内置重试清理测试专用用户目录。
  await new Promise(r => setTimeout(r, 500))
  try { fs.rmSync(userData, { recursive: true, force: true, maxRetries: 6, retryDelay: 400 }) } catch { /* 尽力清理 */ }
}

const failed = summary.filter((s) => !s.ok)
console.log(`\n${summary.length - failed.length}/${summary.length} 项通过`)
process.exit(failed.length ? 1 : 0)
