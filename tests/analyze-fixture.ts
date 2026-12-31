// 引擎层自检：直接用共享打分器对夹具回答打分，不经过界面。运行：bun run tests/analyze-fixture.ts
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { decodeDetector } from '../shared/detector-codec'
import { analyzeSharedOutputs } from '../shared/shared-detector'
import type { Bank } from '../shared/types'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// 依赖安装在工作区 web 下，用 web/package.json 作为解析起点。
const { decompress } = createRequire(path.join(root, 'web', 'package.json'))('fzstd') as typeof import('fzstd')
const dataDir = path.join(root, 'web', 'public', 'data')
const manifest = JSON.parse(readFileSync(path.join(dataDir, 'manifest.json'), 'utf8')) as Record<string, { parts: string[] }>
function readPart(name: string): Uint8Array {
  // 分片是同一个 zstd 流的切片：先按顺序拼接压缩字节，再整体解压。
  const compressed = manifest[name].parts.map((p) => new Uint8Array(readFileSync(path.join(dataDir, 'chunks', p))))
  const merged = new Uint8Array(compressed.reduce((n, b) => n + b.length, 0))
  let offset = 0
  for (const b of compressed) {
    merged.set(b, offset)
    offset += b.length
  }
  return decompress(merged)
}
const bank = JSON.parse(new TextDecoder().decode(readPart('bank_index.json'))) as Bank
const detector = decodeDetector(readPart('shared_detector.bin'))
const fixture = JSON.parse(readFileSync(path.join(root, 'tests', 'fixtures', 'replies.json'), 'utf8')) as Record<string, { numbers: number[] }[]>
const model = process.argv[2] ?? 'qwen3.8-max-0902'
if (!fixture[model] || fixture[model].length < 3) {
  console.error(`FAIL 夹具中型号 ${model} 的回答不足 3 条`)
  process.exit(1)
}
const counts = [310, 293, 303]
const outputs = counts.map((n, i) => ({ text: fixture[model][i].numbers.slice(0, n).join(', '), expected_count: n }))
const analysis = analyzeSharedOutputs(outputs, bank, detector, { allowPartial: true })
console.log('used:', analysis.used_outputs, 'prediction:', analysis.prediction)
console.log('diagnostics:', JSON.stringify(analysis.diagnostics.map((d) => ({ accepted: d.accepted, reason: (d as { reason?: string }).reason }))))
for (const r of analysis.results.slice(0, 5)) console.log((r.display_name || r.model).padEnd(24), r.score.toFixed(4), r.probability)

const top = analysis.results[0]
const ok = analysis.used_outputs === 3 && Boolean(top) && (top.model === model || top.display_name === model)
if (!ok) {
  console.error(`FAIL 引擎自检未通过：期望首选 ${model}，实际首选 ${top ? `${top.model}（${top.display_name}）` : '无'}，有效回答 ${analysis.used_outputs}/3`)
  process.exit(1)
}
console.log(`PASS 引擎自检通过：首选 ${top.display_name || top.model}，置信度 ${top.probability}`)
