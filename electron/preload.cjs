// Dubias 桌面版 · 预加载脚本
// 只向页面暴露白名单能力：流式网络请求、窗口控制、主题通知、关于对话框。渲染进程拿不到 Node。
'use strict'

const { contextBridge, ipcRenderer } = require('electron')

/** @type {Map<number, (event: object) => void>} */
const listeners = new Map()
let nextRequestId = 0

ipcRenderer.on('dubias:net-event', (_event, id, payload) => {
  const listener = listeners.get(id)
  if (!listener) return
  if (payload && (payload.type === 'end' || payload.type === 'error' || payload.type === 'abort')) listeners.delete(id)
  try {
    listener(payload)
  } catch {
    /* 页面回调异常不应打断后续事件 */
  }
})

contextBridge.exposeInMainWorld('dubiasNative', {
  isDesktop: true,
  platform: process.platform,
  /** 发起一次主进程网络请求；事件按 headers → chunk* → end/error 顺序回调。返回请求编号，可用于中止。 */
  openRequest(request, onEvent) {
    const id = ++nextRequestId
    listeners.set(id, onEvent)
    ipcRenderer.send('dubias:net-open', { ...request, id })
    return id
  },
  abortRequest(id) {
    listeners.delete(id)
    ipcRenderer.send('dubias:net-abort', id)
  },
  setTheme(theme) {
    ipcRenderer.send('dubias:theme', theme === 'dark' ? 'dark' : 'light')
  },
  openExternal(url) {
    ipcRenderer.send('dubias:open-external', String(url))
  },
  about() {
    return ipcRenderer.invoke('dubias:about')
  },
  getInfo() {
    return ipcRenderer.invoke('dubias:info')
  },
  /** 读取本机 Agent 接入信息（本地 HTTP API 地址与令牌、MCP 客户端配置片段）。 */
  agentApiInfo() {
    return ipcRenderer.invoke('dubias:agent-api')
  },
  /** 自绘窗口控制按钮：最小化、最大化/还原、关闭，以及最大化状态订阅。 */
  windowControls: {
    minimize() {
      ipcRenderer.send('dubias:window', 'minimize')
    },
    toggleMaximize() {
      ipcRenderer.send('dubias:window', 'toggle-maximize')
    },
    close() {
      ipcRenderer.send('dubias:window', 'close')
    },
    isMaximized() {
      return ipcRenderer.invoke('dubias:window-maximized')
    },
    /** 订阅最大化状态变化；返回取消订阅函数。 */
    onMaximizeChange(callback) {
      const listener = (_event, state) => callback(Boolean(state && state.maximized))
      ipcRenderer.on('dubias:window-state', listener)
      return () => ipcRenderer.removeListener('dubias:window-state', listener)
    },
  },
})
