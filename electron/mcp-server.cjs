// Dubias Desktop stdio MCP 启动入口（纯 Node 运行，不启动 Electron 窗口）。
// 用法：node mcp-server.cjs（或在无 Node 环境下以 ELECTRON_RUN_AS_NODE=1 运行 Dubias.exe 本文件）。
'use strict'

const path = require('node:path')
const { runMcpStdio } = require(path.join(__dirname, 'agent-api.cjs'))

process.on('SIGINT', () => process.exit(0))
process.on('SIGTERM', () => process.exit(0))

runMcpStdio({}).catch((error) => {
  process.stderr.write(`Dubias MCP 启动失败：${error && error.message ? error.message : String(error)}\n`)
  process.exit(1)
})
