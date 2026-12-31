// Dubias 桌面版 · Electron 主进程
// 职责：窗口与标题栏、app:// 本地资源协议、主进程网络桥（绕开浏览器 CORS）、下载与外部链接、关于对话框。
'use strict'

const { app, BrowserWindow, Menu, dialog, ipcMain, nativeTheme, net, protocol, screen, session, shell } = require('electron')
const fs = require('node:fs')
const fsp = require('node:fs/promises')
const path = require('node:path')
const { Readable } = require('node:stream')

const SCHEME = 'app'
const APP_HOST = 'bundle'
const RENDERER_DIR = path.join(__dirname, '..', 'web', 'dist')
const ICON_PATH = path.join(__dirname, '..', 'build', 'icon.ico')

// 显卡驱动异常或远程桌面环境下，可用环境变量 DUBIAS_DISABLE_GPU=1 关闭硬件加速后再启动。
if (process.env.DUBIAS_DISABLE_GPU === '1') app.disableHardwareAcceleration()
// 自动化测试或绿色运行时，可用 DUBIAS_USER_DATA 指定独立的配置与缓存目录。
if (process.env.DUBIAS_USER_DATA) app.setPath('userData', path.resolve(process.env.DUBIAS_USER_DATA))

/** 窗口底色，与 tokens.css 中的 --background 对齐。窗口采用无边框自绘标题栏，最小化/最大化/关闭按钮由页面绘制。 */
const THEMES = {
  light: { background: '#f7f7f7' },
  dark: { background: '#070707' },
}

const CSP = [
  "default-src 'self'",
  // 打分内核是 WebAssembly，需要显式允许 wasm-unsafe-eval（不允许 JS eval）。
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  "frame-src 'none'",
].join('; ')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.otf': 'font/otf',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
  '.zst': 'application/octet-stream',
  '.jsonl': 'application/x-ndjson',
}

/** @type {BrowserWindow | null} */
let mainWindow = null
/** 本地 Agent HTTP API 服务实例（仅绑定 127.0.0.1）。 */
let agentServer = null
let agentServerError = ''
/** 正在进行的网络请求：id → AbortController */
const inflight = new Map()
let requestSequence = 0

// ---------------------------------------------------------------------------
// 单实例
// ---------------------------------------------------------------------------
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show()
    mainWindow.focus()
  })
  bootstrap()
}

function bootstrap() {
  app.setAppUserModelId('io.dubias.desktop')
  protocol.registerSchemesAsPrivileged([
    {
      scheme: SCHEME,
      privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true, codeCache: true },
    },
  ])

  app.whenReady().then(() => {
    registerAppProtocol()
    registerIpc()
    hardenSession()
    Menu.setApplicationMenu(null)
    createWindow()
    void startAgentApiServer()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })

  app.on('before-quit', () => {
    for (const entry of inflight.values()) entry.controller.abort()
    inflight.clear()
    if (agentServer) void agentServer.close()
  })
}

// ---------------------------------------------------------------------------
// 本地资源协议 app://bundle/
// ---------------------------------------------------------------------------
function registerAppProtocol() {
  protocol.handle(SCHEME, async (request) => {
    try {
      const url = new URL(request.url)
      if (url.host !== APP_HOST) return new Response('Not Found', { status: 404 })
      let pathname = decodeURIComponent(url.pathname)
      if (pathname === '' || pathname === '/') pathname = '/index.html'
      const target = resolveRendererFile(pathname)
      let data
      try {
        data = await fsp.readFile(target)
      } catch (error) {
        // 单页应用回退：无扩展名的路径交给 index.html，其余返回 404。
        if (!path.extname(pathname)) {
          data = await fsp.readFile(path.join(RENDERER_DIR, 'index.html'))
        } else {
          return new Response('Not Found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } })
        }
      }
      const type = MIME[path.extname(target).toLowerCase()] ?? 'application/octet-stream'
      return new Response(data, {
        status: 200,
        headers: {
          'content-type': type,
          'content-security-policy': CSP,
          'x-content-type-options': 'nosniff',
          'cache-control': 'no-cache',
        },
      })
    } catch (error) {
      return new Response('Bad Request', { status: 400, headers: { 'content-type': 'text/plain; charset=utf-8' } })
    }
  })
}

/** 把 URL 路径映射到 web/dist 内的文件，并阻止目录穿越。 */
function resolveRendererFile(pathname) {
  const relative = path.normalize(pathname).replace(/^[\\/]+/, '')
  const target = path.resolve(RENDERER_DIR, relative)
  const root = path.resolve(RENDERER_DIR)
  if (target !== root && !target.startsWith(root + path.sep)) {
    throw new Error('path outside renderer root')
  }
  return target
}

// ---------------------------------------------------------------------------
// 窗口
// ---------------------------------------------------------------------------
function stateFile() {
  return path.join(app.getPath('userData'), 'window-state.json')
}

function loadWindowState() {
  try {
    const raw = JSON.parse(fs.readFileSync(stateFile(), 'utf8'))
    if (!raw || typeof raw !== 'object') return null
    const { x, y, width, height, maximized } = raw
    if (![x, y, width, height].every((n) => typeof n === 'number' && Number.isFinite(n))) return null
    if (width < 960 || height < 640) return null
    // 窗口至少要有一部分落在某个显示器的可用区域内，换过显示器的旧位置会被丢弃并回到主屏居中。
    const visible = screen.getAllDisplays().some((display) => {
      const area = display.workArea
      const overlapX = Math.min(x + width, area.x + area.width) - Math.max(x, area.x)
      const overlapY = Math.min(y + height, area.y + area.height) - Math.max(y, area.y)
      return overlapX >= 120 && overlapY >= 60
    })
    return visible ? { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height), maximized: Boolean(maximized) } : null
  } catch {
    return null
  }
}

function saveWindowState(win) {
  try {
    if (win.isDestroyed()) return
    const bounds = win.getNormalBounds()
    const data = { ...bounds, maximized: win.isMaximized() }
    fs.writeFileSync(stateFile(), JSON.stringify(data))
  } catch {
    /* 状态文件写入失败不影响使用 */
  }
}

function initialTheme() {
  return nativeTheme.shouldUseDarkColors ? 'dark' : 'light'
}

function createWindow() {
  const saved = loadWindowState()
  const theme = THEMES[initialTheme()]

  mainWindow = new BrowserWindow({
    width: saved?.width ?? 1360,
    height: saved?.height ?? 880,
    x: saved?.x,
    y: saved?.y,
    minWidth: 1000,
    minHeight: 680,
    show: false,
    title: 'Dubias 模型检测',
    icon: ICON_PATH,
    backgroundColor: theme.background,
    // 无边框窗口：顶栏充当标题栏（可拖动），最小化 / 最大化 / 关闭按钮由页面自绘，
    // 与页面内容处于同一绘制层，不再像系统覆盖层那样永远压在最上面。
    frame: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      spellcheck: false,
      devTools: !app.isPackaged,
      backgroundThrottling: false,
    },
  })

  if (saved?.maximized) mainWindow.maximize()

  // 最大化状态变化时通知页面，用于切换“最大化 / 向下还原”按钮图标。
  const sendWindowState = () => {
    if (!mainWindow || mainWindow.isDestroyed() || mainWindow.webContents.isDestroyed()) return
    mainWindow.webContents.send('dubias:window-state', { maximized: mainWindow.isMaximized() })
  }
  for (const event of ['maximize', 'unmaximize', 'restore', 'enter-full-screen', 'leave-full-screen']) {
    mainWindow.on(event, sendWindowState)
  }

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow) return
    mainWindow.show()
    sendWindowState()
  })

  const contentsId = mainWindow.webContents.id
  mainWindow.on('close', () => saveWindowState(mainWindow))
  mainWindow.on('closed', () => {
    abortRequestsFrom(contentsId)
    mainWindow = null
  })

  // 外部链接交给系统浏览器；应用内只允许 app://bundle。
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openExternalSafely(url)
    return { action: 'deny' }
  })
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(`${SCHEME}://${APP_HOST}/`)) return
    event.preventDefault()
    openExternalSafely(url)
  })
  // 页面重新加载或跳转时，旧页面遗留的请求全部中止，避免占用连接与 id。
  mainWindow.webContents.on('did-start-navigation', (_event, _url, isInPlace, isMainFrame) => {
    if (isMainFrame && !isInPlace) abortRequestsFrom(contentsId)
  })
  mainWindow.webContents.on('will-attach-webview', (event) => event.preventDefault())

  // F12 仅在未打包时打开开发者工具，避免成品被误触。
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return
    if (input.key === 'F12' && !app.isPackaged) {
      mainWindow?.webContents.toggleDevTools()
      event.preventDefault()
    }
  })

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    if (!mainWindow || mainWindow.isDestroyed()) return
    dialog
      .showMessageBox(mainWindow, {
        type: 'error',
        title: '界面进程异常退出',
        message: '界面进程异常退出',
        detail: `原因：${details.reason}。是否重新加载界面？`,
        buttons: ['重新加载', '退出'],
        defaultId: 0,
        cancelId: 1,
        noLink: true,
      })
      .then(({ response }) => {
        if (response === 0) mainWindow?.reload()
        else app.quit()
      })
  })

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    if (errorCode === -3 || !mainWindow) return // 用户主动取消的导航
    dialog.showErrorBox('界面加载失败', `无法加载 ${validatedURL || '应用界面'}（${errorDescription || errorCode}）。请重新安装或联系维护者。`)
  })

  mainWindow.loadURL(`${SCHEME}://${APP_HOST}/index.html`)
}

function openExternalSafely(url) {
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') shell.openExternal(parsed.href)
  } catch {
    /* 非 URL 直接忽略 */
  }
}

// ---------------------------------------------------------------------------
// 会话安全与下载
// ---------------------------------------------------------------------------
function hardenSession() {
  const ses = session.defaultSession
  // 只放行复制/粘贴所需的剪贴板写权限，其余网页权限（摄像头、定位、通知等）一律拒绝。
  const allowed = new Set(['clipboard-sanitized-write'])
  ses.setPermissionRequestHandler((_webContents, permission, callback) => callback(allowed.has(permission)))
  ses.setPermissionCheckHandler((_webContents, permission) => allowed.has(permission))

  // 导出文件时弹出系统“另存为”对话框，默认文件名与类型沿用页面给出的名称。
  ses.on('will-download', (_event, item) => {
    const name = item.getFilename()
    const ext = path.extname(name).toLowerCase()
    const filters =
      ext === '.png'
        ? [{ name: 'PNG 图片', extensions: ['png'] }]
        : ext === '.json'
          ? [{ name: 'JSON 文件', extensions: ['json'] }]
          : ext === '.jsonl'
            ? [{ name: 'JSON Lines 文件', extensions: ['jsonl'] }]
            : [{ name: '所有文件', extensions: ['*'] }]
    item.setSaveDialogOptions({
      title: '保存导出文件',
      defaultPath: path.join(app.getPath('downloads'), name),
      filters,
    })
  })
}

// ---------------------------------------------------------------------------
// 主进程网络桥：渲染进程的跨域 fetch 走这里，不受浏览器 CORS 与请求头限制
// ---------------------------------------------------------------------------
function isTrustedSender(sender) {
  return Boolean(mainWindow && !mainWindow.isDestroyed() && sender === mainWindow.webContents)
}

function abortRequestsFrom(webContentsId) {
  if (webContentsId === undefined) return
  for (const [id, entry] of inflight) {
    if (entry.senderId === webContentsId) {
      entry.controller.abort()
      inflight.delete(id)
    }
  }
}

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308])
const MAX_REDIRECTS = 5

/** 仅允许同源跳转，或同主机从 http 升级到 https（默认 443 端口）。跨源跳转不自动携带密钥。 */
function canAutoFollowRedirect(from, to) {
  if (to.protocol !== 'http:' && to.protocol !== 'https:') return false
  if (to.origin === from.origin) return true
  return from.protocol === 'http:' && to.protocol === 'https:' && to.hostname === from.hostname && (!to.port || to.port === '443')
}

/**
 * 单跳请求：Electron 的 redirect: 'manual' 会直接取消跳转并抛 "Redirect was cancelled"，
 * 因此用 net.request 监听 redirect 事件捕获目标地址、主动不调用 followRedirect，统一封装成 Response 返回。
 */
function rawFetch(url, init) {
  return new Promise((resolve, reject) => {
    const req = net.request({ url, method: init.method, redirect: 'manual', credentials: 'omit', cache: 'no-store' })
    for (const [name, value] of Object.entries(init.headers || {})) req.setHeader(name, value)
    const signal = init.signal
    let settled = false
    let redirectInfo = null

    const onAbort = () => {
      if (settled) return
      settled = true
      signal?.removeEventListener('abort', onAbort)
      try {
        req.abort()
      } catch {
        /* 已结束的请求忽略中止异常 */
      }
      reject(Object.assign(new Error('The operation was aborted.'), { name: 'AbortError' }))
    }
    if (signal?.aborted) {
      onAbort()
      return
    }
    signal?.addEventListener('abort', onAbort, { once: true })

    req.on('redirect', (statusCode, _method, redirectUrl, responseHeaders) => {
      const headers = []
      for (const [name, value] of Object.entries(responseHeaders || {})) {
        if (Array.isArray(value)) for (const v of value) headers.push([name, String(v)])
        else if (value !== undefined) headers.push([name, String(value)])
      }
      const loc = redirectUrl || (Array.isArray(responseHeaders?.location) ? responseHeaders.location[0] : responseHeaders?.location) || ''
      redirectInfo = { status: statusCode, location: loc, headers }
    })
    req.on('response', (res) => {
      if (settled) {
        res.resume()
        return
      }
      settled = true
      signal?.removeEventListener('abort', onAbort)
      const headers = []
      for (const [name, value] of Object.entries(res.headers || {})) {
        if (Array.isArray(value)) for (const v of value) headers.push([name, String(v)])
        else if (value !== undefined) headers.push([name, String(value)])
      }
      const noBody = res.statusCode === 204 || res.statusCode === 205 || res.statusCode === 304
      if (noBody) res.resume()
      const stream = noBody ? null : Readable.toWeb(res)
      if (signal && stream) {
        const onBodyAbort = () => {
          try {
            res.destroy()
          } catch {
            /* 流已关闭 */
          }
        }
        signal.addEventListener('abort', onBodyAbort, { once: true })
        res.on('close', () => signal.removeEventListener('abort', onBodyAbort))
      }
      resolve(new Response(stream, { status: res.statusCode, statusText: res.statusMessage || '', headers }))
    })
    req.on('error', (error) => {
      if (settled) return
      settled = true
      signal?.removeEventListener('abort', onAbort)
      // redirect 事件后未调用 followRedirect 被取消时，把捕获到的 3xx 当作正常响应返回给上层跳转循环。
      if (redirectInfo) {
        resolve(new Response(null, { status: redirectInfo.status, headers: redirectInfo.headers }))
        return
      }
      reject(error)
    })

    if (init.body !== undefined && init.body !== null && init.method !== 'GET' && init.method !== 'HEAD') req.write(init.body)
    req.end()
  })
}

/**
 * 手动跟随重定向：同源与 http→https 同主机升级最多跟随 5 次并保留请求头。
 * 跨源跳转：policy 为 error 时抛错说明原因（防止 x-api-key 等非标准密钥头泄露）；policy 为 follow 时剥离密钥头后跟随。
 */
async function fetchWithSafeRedirects(initialUrl, init, policy) {
  let currentUrl = new URL(initialUrl)
  let method = init.method
  let body = init.body
  const headers = { ...init.headers }
  for (let hop = 0; ; hop++) {
    const response = await rawFetch(currentUrl.href, {
      ...init,
      method,
      headers,
      body: method === 'GET' || method === 'HEAD' ? undefined : body,
    })
    if (!REDIRECT_STATUSES.has(response.status)) return response
    const location = response.headers.get('location')
    if (!location || policy === 'manual') return response
    try {
      if (response.body) await response.body.cancel()
    } catch {
      /* 取消读取 3xx 响应体失败不影响后续跳转 */
    }
    if (hop >= MAX_REDIRECTS) throw new Error(`接口重定向次数过多（超过 ${MAX_REDIRECTS} 次）`)
    const nextUrl = new URL(location, currentUrl)
    if (nextUrl.protocol !== 'http:' && nextUrl.protocol !== 'https:') {
      throw new Error(`接口跳转到了不支持的地址协议（${nextUrl.protocol}）`)
    }
    if (!canAutoFollowRedirect(currentUrl, nextUrl)) {
      if (policy === 'error') {
        throw new Error(`接口返回跨站跳转（HTTP ${response.status}），为防止 API Key 泄露未自动跟随，请把接口地址改为最终地址`)
      }
      for (const name of Object.keys(headers)) {
        if (/^(authorization|proxy-authorization|x-api-key|x-goog-api-key|cookie)$/i.test(name)) delete headers[name]
      }
    }
    if (response.status === 303 || ((response.status === 301 || response.status === 302) && method === 'POST')) {
      method = 'GET'
      body = undefined
      for (const name of Object.keys(headers)) {
        if (name.toLowerCase() === 'content-type' || name.toLowerCase() === 'content-length') delete headers[name]
      }
    }
    currentUrl = nextUrl
  }
}

// 与 web/src/lib/config.ts 的 PROFILES_STORAGE_KEY 保持一致：只读取出桌面已保存预设，在主进程内存里代跑，密钥不经过 HTTP 响应。
const PROFILES_STORAGE_KEY = 'fingerpoint-detect-profiles-v1'

async function loadDesktopProfilesForApi() {
  if (!mainWindow || mainWindow.isDestroyed()) return []
  try {
    const raw = await mainWindow.webContents.executeJavaScript(
      `(() => { try { return window.localStorage.getItem(${JSON.stringify(PROFILES_STORAGE_KEY)}) } catch { return null } })()`,
      true,
    )
    if (typeof raw !== 'string' || !raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed && parsed.profiles) ? parsed.profiles : []
  } catch {
    return []
  }
}

async function startAgentApiServer() {
  if (process.env.DUBIAS_DISABLE_AGENT_API === '1') return
  try {
    const bundlePath = app.isPackaged
      ? path.join(process.resourcesPath, 'agent', 'agent-api.cjs')
      : path.join(__dirname, 'agent-api.cjs')
    const dataDir = app.isPackaged
      ? path.join(process.resourcesPath, 'agent', 'data')
      : path.join(__dirname, '..', 'web', 'public', 'data')
    const { createContext, startAgentHttpServer } = require(bundlePath)
    const ctx = createContext({ dataDir, storeDir: app.getPath('userData'), version: app.getVersion() })
    agentServer = await startAgentHttpServer({
      ctx,
      port: process.env.DUBIAS_API_PORT !== undefined ? Number(process.env.DUBIAS_API_PORT) : undefined,
      loadDesktopProfiles: loadDesktopProfilesForApi,
    })
    agentServerError = ''
  } catch (error) {
    agentServer = null
    agentServerError = error && error.message ? String(error.message) : String(error)
  }
}

function registerIpc() {
  ipcMain.handle('dubias:agent-api', (event) => {
    if (!isTrustedSender(event.sender)) return null
    const mcpScript = app.isPackaged
      ? path.join(process.resourcesPath, 'agent', 'mcp-server.cjs')
      : path.join(__dirname, 'mcp-server.cjs')
    return {
      running: Boolean(agentServer),
      url: agentServer ? agentServer.url : '',
      port: agentServer ? agentServer.port : 0,
      token: agentServer ? agentServer.token : '',
      error: agentServerError,
      mcpConfig: {
        mcpServers: {
          dubias: {
            command: process.execPath,
            args: [mcpScript],
            env: { ELECTRON_RUN_AS_NODE: '1' },
          },
        },
      },
    }
  })

  ipcMain.on('dubias:net-open', (event, payload) => {
    if (!isTrustedSender(event.sender) || !payload || typeof payload !== 'object') return
    const { url, method, headers, body, redirect } = payload
    let parsed
    try {
      parsed = new URL(url)
    } catch {
      return
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return

    const id = typeof payload.id === 'number' && Number.isFinite(payload.id) ? payload.id : ++requestSequence
    // 同一编号仍有旧请求在途（例如页面重载后编号从头开始）：中止旧请求，让新请求接管编号。
    const previous = inflight.get(id)
    if (previous) {
      previous.controller.abort()
      inflight.delete(id)
    }
    const controller = new AbortController()
    inflight.set(id, { controller, senderId: event.sender.id })
    const sender = event.sender
    // 编号被新请求接管后，旧请求的迟到事件一律丢弃，避免干扰新请求。
    const ownsRequest = () => inflight.get(id)?.controller === controller
    const send = (data) => {
      if (!ownsRequest() || sender.isDestroyed()) return
      sender.send('dubias:net-event', id, data)
    }

    ;(async () => {
      try {
        const requestHeaders = {}
        if (Array.isArray(headers)) {
          for (const pair of headers) {
            if (Array.isArray(pair) && typeof pair[0] === 'string' && typeof pair[1] === 'string') requestHeaders[pair[0]] = pair[1]
          }
        }
        const init = {
          method: typeof method === 'string' && method ? method.toUpperCase() : 'GET',
          headers: requestHeaders,
          signal: controller.signal,
          credentials: 'omit',
          cache: 'no-store',
        }
        if (body !== null && body !== undefined && init.method !== 'GET' && init.method !== 'HEAD') init.body = body
        const redirectPolicy = redirect === 'error' ? 'error' : redirect === 'manual' ? 'manual' : 'follow'

        const response = await fetchWithSafeRedirects(parsed.href, init, redirectPolicy)
        send({
          type: 'headers',
          status: response.status,
          statusText: response.statusText,
          headers: Array.from(response.headers.entries()),
        })
        if (!response.body) {
          send({ type: 'end' })
          return
        }
        const reader = response.body.getReader()
        const decoder = new TextDecoder('utf-8')
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          const text = decoder.decode(value, { stream: true })
          if (text) send({ type: 'chunk', data: text })
        }
        const tail = decoder.decode()
        if (tail) send({ type: 'chunk', data: tail })
        send({ type: 'end' })
      } catch (error) {
        if (controller.signal.aborted) send({ type: 'abort' })
        else send({ type: 'error', message: error && error.message ? String(error.message) : 'network error' })
      } finally {
        if (ownsRequest()) inflight.delete(id)
      }
    })()
  })

  ipcMain.on('dubias:net-abort', (event, id) => {
    if (!isTrustedSender(event.sender)) return
    const entry = inflight.get(id)
    if (entry) entry.controller.abort()
  })

  ipcMain.on('dubias:theme', (event, theme) => {
    if (!isTrustedSender(event.sender)) return
    const next = THEMES[theme === 'dark' ? 'dark' : 'light']
    if (mainWindow && !mainWindow.isDestroyed()) {
      try {
        mainWindow.setBackgroundColor(next.background)
      } catch {
        /* 个别平台不支持动态改底色，忽略 */
      }
    }
  })

  // 自绘窗口控制按钮（最小化 / 最大化或还原 / 关闭）。
  ipcMain.on('dubias:window', (event, action) => {
    if (!isTrustedSender(event.sender) || !mainWindow || mainWindow.isDestroyed()) return
    if (action === 'minimize') mainWindow.minimize()
    else if (action === 'toggle-maximize') {
      if (mainWindow.isMaximized()) mainWindow.unmaximize()
      else mainWindow.maximize()
    } else if (action === 'close') mainWindow.close()
  })

  ipcMain.handle('dubias:window-maximized', (event) => {
    if (!isTrustedSender(event.sender) || !mainWindow || mainWindow.isDestroyed()) return false
    return mainWindow.isMaximized()
  })

  ipcMain.on('dubias:open-external', (event, url) => {
    if (!isTrustedSender(event.sender)) return
    openExternalSafely(String(url))
  })

  ipcMain.handle('dubias:info', (event) => {
    if (!isTrustedSender(event.sender)) return null
    return {
      name: app.getName(),
      version: app.getVersion(),
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
      platform: process.platform,
      packaged: app.isPackaged,
    }
  })

  ipcMain.handle('dubias:about', async (event) => {
    if (!isTrustedSender(event.sender)) return
    const options = {
      type: 'info',
      title: '关于 Dubias 桌面版',
      message: 'Dubias 桌面版',
      detail: [
        `版本 ${app.getVersion()}`,
        '',
        '在本机判断 API 或聊天模型背后的真实型号。检测引擎与指纹参考库来自开源项目 Dubias（github.com/Ikaleio/dubias），依据 MIT 许可使用。',
        '桌面版软件整体按随附 LICENSE 授权：个人与团队可免费使用，禁止销售与冒充原创。',
        '',
        '指纹比对全部在本机完成，不收集任何使用数据；API 密钥仅保存在本机，由应用直接发送至所填写的接口。',
        '',
        `Electron ${process.versions.electron} · Chromium ${process.versions.chrome} · Node ${process.versions.node}`,
      ].join('\n'),
      buttons: ['确定'],
      defaultId: 0,
      noLink: true,
    }
    if (mainWindow && !mainWindow.isDestroyed()) await dialog.showMessageBox(mainWindow, options)
    else await dialog.showMessageBox(options)
  })
}
