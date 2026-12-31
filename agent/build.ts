// 将 agent/core + http + mcp 连同 shared/ 引擎与 fzstd 打包为单个自包含 CommonJS 文件（electron/agent-api.cjs）。
// 产出物只依赖 Node 内置模块，可直接在 Node 或 Electron 主进程中 require；不写任何时间戳以保证构建可重复。
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const root = path.resolve(import.meta.dir, '..')
const outfile = path.join(root, 'electron', 'agent-api.cjs')
// fzstd 由 web 工作区依赖提供，构建时解析其真实文件位置并内联打包，运行时无需 node_modules。
const webRequire = createRequire(path.join(root, 'web', 'package.json'))
const fzstdEntry = webRequire.resolve('fzstd')

const result = await Bun.build({
  entrypoints: [path.join(root, 'agent', 'index.ts')],
  outdir: path.join(root, 'electron'),
  naming: 'agent-api.cjs',
  target: 'node',
  format: 'cjs',
  minify: false,
  sourcemap: 'none',
  legalComments: 'none',
  plugins: [{
    name: 'resolve-web-fzstd',
    setup(build) {
      build.onResolve({ filter: /^fzstd$/ }, () => ({ path: fzstdEntry }))
    },
  }],
})

if (!result.success) {
  for (const log of result.logs) console.error(log)
  process.exit(1)
}

fs.copyFileSync(path.join(root, 'agent', 'mcp-server.cjs'), path.join(root, 'electron', 'mcp-server.cjs'))
const kb = (fs.statSync(outfile).size / 1024).toFixed(1)
console.log(`Built electron/agent-api.cjs (${kb} KB) and electron/mcp-server.cjs`)
