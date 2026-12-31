// 布局审计：在最小、默认、宽屏三种窗口尺寸下检查横向溢出、顶栏与窗口控制按钮的间距。
// 运行：node tests/audit-layout.mjs；任一尺寸横向溢出、高级设置未展开或有页面错误时以非零退出码结束。
import { _electron as electron } from 'playwright-core'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'tests', 'output', 'audit')
fs.mkdirSync(outDir, { recursive: true })
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'dubias-audit-'))
const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
env.DUBIAS_USER_DATA = userData
env.DUBIAS_DISABLE_GPU = '1'

const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: root, env })
const page = await app.firstWindow()
const problems = []
let failures = 0
page.on('console', (msg) => {
  if (msg.type() === 'error' && !/GL Driver|GPU stall/.test(msg.text())) problems.push(msg.text())
})
page.on('pageerror', (err) => problems.push(err.message))
const resize = (width, height) =>
  app.evaluate(({ BrowserWindow }, size) => {
    const win = BrowserWindow.getAllWindows()[0]
    win.unmaximize()
    win.setBounds({ x: 40, y: 40, width: size.width, height: size.height })
  }, { width, height })

// 截图在无 GPU 的受限环境中偶发超时；截图失败只告警，不影响布局判定，也不遗留未关闭的窗口。
async function safeShot(name) {
  try {
    await page.screenshot({ path: path.join(outDir, name), timeout: 20000 })
  } catch {
    console.log(`WARN  截图超时（不影响布局判定）：${name}`)
  }
}

async function metrics(label) {
  const m = await page.evaluate(() => {
    const doc = document.documentElement
    const actions = document.querySelector('.fp-topbar-actions')
    const rect = actions?.getBoundingClientRect()
    const envWidth = getComputedStyle(doc).getPropertyValue('--titlebar-probe')
    return {
      innerWidth: window.innerWidth,
      clientWidth: doc.clientWidth,
      scrollWidth: doc.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      topbarPaddingRight: parseFloat(getComputedStyle(document.querySelector('.fp-topbar-inner')).paddingRight),
      actionsGapRight: rect ? Math.round(window.innerWidth - rect.right) : null,
      envProbe: envWidth,
    }
  })
  const overflow = m.scrollWidth > m.clientWidth + 1
  if (overflow) failures++
  console.log(`${overflow ? 'FAIL' : 'PASS'}  ${label}  ${m.innerWidth}px  scrollWidth=${m.scrollWidth} clientWidth=${m.clientWidth} topbarPadR=${m.topbarPaddingRight} actionsGap=${m.actionsGapRight}`)
  return m
}

try {
  await page.waitForLoadState('domcontentloaded')
  await page.waitForTimeout(4000)
  await page.getByRole('button', { name: '我已理解以上三点，继续使用' }).click()
  // 首次启动会接着弹出新手指引，先点“开始使用”关闭，再开始尺寸审计。
  const guide = page.getByRole('dialog', { name: '新手指引' })
  if (await guide.waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)) {
    await page.getByRole('button', { name: '开始使用' }).click()
    await guide.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {})
  }
  await page.locator('#sample-panel-0').waitFor()

  for (const [w, h] of [
    [1000, 680],
    [1362, 884],
    [1920, 1080],
  ]) {
    await resize(w, h)
    await page.waitForTimeout(700)
    await metrics(`首页 手动模式 ${w}x${h}`)
    await safeShot(`home-${w}.png`)
  }

  // API 模式：真正展开“高级设置”后检查最小与宽屏尺寸。
  await page.getByRole('button', { name: 'API', exact: true }).click()
  await page.waitForTimeout(700)
  const advanced = page.getByRole('button', { name: /高级设置/ })
  await advanced.click()
  await page.waitForTimeout(500)
  const advExpanded = (await advanced.getAttribute('aria-expanded')) === 'true'
  console.log(`${advExpanded ? 'PASS' : 'FAIL'}  API 高级设置已实际展开`)
  if (!advExpanded) failures++

  for (const [w, h] of [
    [1000, 680],
    [1920, 1080],
  ]) {
    await resize(w, h)
    await page.waitForTimeout(700)
    await metrics(`API 高级设置展开 ${w}x${h}`)
    await safeShot(`api-${w}.png`)
  }

  // 样本库：最小
  await resize(1000, 680)
  await page.getByRole('link', { name: '样本库' }).click()
  await page.waitForTimeout(1800)
  await metrics('样本库 1000x680')
  await safeShot('library-1000.png')

  if (problems.length) {
    failures += problems.length
    console.log(`FAIL 页面错误：${problems.slice(0, 3).join(' | ')}`)
  } else {
    console.log('PASS 无页面错误')
  }
} catch (error) {
  failures++
  console.error(`FAIL 布局审计流程异常中断：${error?.message || error}`)
} finally {
  await app.close().catch(() => {})
  await new Promise(r => setTimeout(r, 500))
  try { fs.rmSync(userData, { recursive: true, force: true, maxRetries: 6, retryDelay: 400 }) } catch { /* 位于系统临时目录，尽力清理 */ }
}

console.log(failures ? `\n布局审计未通过（${failures} 处失败）` : '\n6 个尺寸场景全部通过，高级设置已展开且无页面错误')
if (failures) process.exit(1)
