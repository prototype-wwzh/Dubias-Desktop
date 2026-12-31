/**
 * 桌面端桥接（仅 Electron 环境生效，浏览器中全部为空操作）。
 * 1. 把跨域 fetch 交给主进程转发：没有浏览器 CORS 限制，也不受浏览器禁止请求头的约束。
 * 2. 把页面深浅色同步给主进程，让窗口控制按钮与顶栏底色保持一致。
 */
export interface NativeNetEvent {
  type: 'headers' | 'chunk' | 'end' | 'error' | 'abort'
  status?: number
  statusText?: string
  headers?: [string, string][]
  data?: string
  message?: string
}

interface NativeRequest {
  id?: number
  url: string
  method: string
  headers: [string, string][]
  body: string | null
  redirect: string
}

export interface NativeInfo {
  name: string
  version: string
  electron: string
  chrome: string
  node: string
  platform: string
  packaged: boolean
}

export interface AgentApiInfo {
  running: boolean
  url: string
  port: number
  token: string
  error: string
  mcpConfig: { mcpServers: { dubias: { command: string; args: string[]; env: Record<string, string> } } }
}

export interface WindowControlsBridge {
  minimize(): void
  toggleMaximize(): void
  close(): void
  isMaximized(): Promise<boolean>
  /** 订阅最大化状态变化；返回取消订阅函数。 */
  onMaximizeChange(callback: (maximized: boolean) => void): () => void
}

interface NativeBridge {
  isDesktop: true
  platform: string
  openRequest(request: NativeRequest, onEvent: (event: NativeNetEvent) => void): number
  abortRequest(id: number): void
  setTheme(theme: 'light' | 'dark'): void
  openExternal(url: string): void
  about(): Promise<void>
  getInfo(): Promise<NativeInfo | null>
  agentApiInfo(): Promise<AgentApiInfo | null>
  windowControls: WindowControlsBridge
}

declare global {
  interface Window {
    dubiasNative?: NativeBridge
  }
}

export const native: NativeBridge | undefined = typeof window !== 'undefined' ? window.dubiasNative : undefined
export const isDesktop = Boolean(native?.isDesktop)

function abortError() {
  return new DOMException('The operation was aborted.', 'AbortError')
}

function bridgeFetch(bridge: NativeBridge, url: string, init: RequestInit | undefined): Promise<Response> {
  const signal = init?.signal ?? undefined
  if (signal?.aborted) return Promise.reject(abortError())

  const method = (init?.method ?? 'GET').toUpperCase()
  const headers = new Headers(init?.headers ?? undefined)
  let body: string | null = null
  if (init?.body !== undefined && init?.body !== null) {
    if (typeof init.body === 'string') body = init.body
    else if (init.body instanceof URLSearchParams) body = init.body.toString()
    else return Promise.reject(new TypeError('Unsupported request body'))
  }
  const redirect = typeof init?.redirect === 'string' ? init.redirect : 'follow'

  return new Promise<Response>((resolve, reject) => {
    let controller: ReadableStreamDefaultController<Uint8Array> | null = null
    let id = 0
    let headersReceived = false
    let finished = false
    const encoder = new TextEncoder()

    const cleanup = () => signal?.removeEventListener('abort', onAbort)
    const fail = (error: Error) => {
      if (finished) return
      finished = true
      cleanup()
      if (id) bridge.abortRequest(id)
      if (!headersReceived) reject(error)
      else {
        try {
          controller?.error(error)
        } catch {
          /* 流已关闭 */
        }
      }
    }
    const onAbort = () => fail(abortError())

    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        controller = c
      },
      cancel() {
        if (finished) return
        finished = true
        cleanup()
        if (id) bridge.abortRequest(id)
      },
    })

    signal?.addEventListener('abort', onAbort, { once: true })

    id = bridge.openRequest({ url, method, headers: Array.from(headers.entries()), body, redirect }, (event) => {
      if (event.type === 'headers') {
        headersReceived = true
        const status = typeof event.status === 'number' ? event.status : 200
        const headerList = new Headers()
        for (const [name, value] of event.headers ?? []) headerList.append(name, value)
        try {
          const statusText = event.statusText ?? ''
          // 204、205、304 按规范不能携带响应体
          if (status === 204 || status === 205 || status === 304) resolve(new Response(null, { status, statusText, headers: headerList }))
          else resolve(new Response(stream, { status, statusText, headers: headerList }))
        } catch (error) {
          fail(error instanceof Error ? error : new TypeError('Invalid response'))
        }
      } else if (event.type === 'chunk') {
        if (finished || typeof event.data !== 'string' || !event.data) return
        controller?.enqueue(encoder.encode(event.data))
      } else if (event.type === 'end') {
        if (finished) return
        finished = true
        cleanup()
        try {
          controller?.close()
        } catch {
          /* 流已关闭 */
        }
      } else if (event.type === 'error') {
        // 主进程会给出具体原因（如 net::ERR_CONNECTION_REFUSED 或跨站跳转拦截说明），透传给上层详情展示。
        fail(new TypeError(event.message && event.message.trim() ? event.message : 'Failed to fetch'))
      } else if (event.type === 'abort') {
        fail(abortError())
      }
    })
  })
}

function installDesktopFetch(bridge: NativeBridge) {
  const original = window.fetch.bind(window)
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    let url: URL
    try {
      url = new URL(rawUrl, location.href)
    } catch {
      return original(input, init)
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return original(input, init)
    if (url.origin === location.origin) return original(input, init)
    if (input instanceof Request) {
      if (init?.body === undefined && input.body !== null) return original(input, init)
      const mergedInit: RequestInit = {
        method: input.method,
        headers: input.headers,
        signal: input.signal,
        ...init,
      }
      if (init?.headers) {
        const merged = new Headers(input.headers)
        new Headers(init.headers).forEach((value, name) => merged.set(name, value))
        mergedInit.headers = merged
      }
      return bridgeFetch(bridge, url.href, mergedInit)
    }
    return bridgeFetch(bridge, url.href, init)
  }) as typeof window.fetch
}

function installThemeSync(bridge: NativeBridge) {
  const report = () => bridge.setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light')
  report()
  new MutationObserver(report).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
}

/** 在 React 渲染前安装桌面桥接。 */
export function installDesktop() {
  if (!native) return
  document.documentElement.classList.add('is-desktop')
  installDesktopFetch(native)
  installThemeSync(native)
}
