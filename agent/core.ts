// Dubias 桌面版 · Agent 核心引擎（供本地 HTTP API 与 stdio MCP 共用，无界面、无外部数据下载）。
// 安全约定：apiKey 只在本模块单次调用内存中使用；绝不写入磁盘、绝不写日志、绝不包含在返回结果中。
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { decompress } from 'fzstd'
import { decodeDetector } from '../shared/detector-codec'
import { analyzeSharedOutputs } from '../shared/shared-detector'
import { generateChallenges } from '../shared/challenge-browser.js'
import { testApi } from '../shared/detection'
import { completionHeaders, isOpenCodeUrl, isServiceTier, openCodeSessionId, type CompletionTransport } from '../shared/completion-request'
import { fetchModelList, modelsPageUrl, type ModelsTransport } from '../shared/model-list'
import { redactRequestValues } from '../shared/privacy'
import { isApiFormat, type Analysis, type ApiConfig, type Bank, type Output } from '../shared/types'
import { headerOverrides } from '../worker/main.js'

export const SERVICE_NAME = 'Dubias Desktop Agent API'
export const DEFAULT_API_PORT = 17365
const PROFILES_FILE = 'api-profiles.json'
const SENSITIVE_HEADER_RE = /^(?:authorization|proxy-authorization|api-key|x-api-key|x-goog-api-key|x-auth-token|x-access-token|cookie|set-cookie)$/i
const SK_TOKEN_RE = /\bsk-(?:ant-)?[A-Za-z0-9_-]{10,}\b/g
const BEARER_RE = /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/gi

export class AgentError extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export interface EngineContext {
  dataDir: string
  storeDir: string
  version: string
}

interface ManifestEntry { parts: string[] }

interface LoadedEngine {
  bank: Bank
  detector: ReturnType<typeof decodeDetector>
}

const engineCache = new Map<string, LoadedEngine>()

function readCompressedPart(dataDir: string, manifest: Record<string, ManifestEntry>, name: string): Uint8Array {
  const entry = manifest[name]
  if (!entry || !Array.isArray(entry.parts) || !entry.parts.length) throw new Error(`指纹库清单缺少 ${name}`)
  const buffers = entry.parts.map(part => fs.readFileSync(path.join(dataDir, 'chunks', part)))
  return decompress(new Uint8Array(Buffer.concat(buffers)))
}

export function resolveDataDir(explicit?: string): string {
  const candidates = [
    explicit,
    process.env.DUBIAS_DATA_DIR,
    path.join(__dirname, 'data'),
    path.join(__dirname, '..', 'web', 'public', 'data'),
    path.join(process.cwd(), 'web', 'public', 'data'),
  ].filter((x): x is string => Boolean(x)).map(x => path.resolve(x))
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'manifest.json'))) return dir
  }
  throw new Error(`未找到内置指纹库目录（manifest.json）。已检查：${candidates.join('；')}`)
}

export function resolveStoreDir(explicit?: string): string {
  if (explicit) return path.resolve(explicit)
  if (process.env.DUBIAS_USER_DATA) return path.resolve(process.env.DUBIAS_USER_DATA)
  if (process.env.APPDATA) return path.join(process.env.APPDATA, 'Dubias')
  return path.join(os.homedir(), '.dubias')
}

export function createContext(options: { dataDir?: string; storeDir?: string; version?: string } = {}): EngineContext {
  const storeDir = resolveStoreDir(options.storeDir)
  fs.mkdirSync(storeDir, { recursive: true })
  return {
    dataDir: resolveDataDir(options.dataDir),
    storeDir,
    version: options.version || process.env.DUBIAS_VERSION || '1.0.0',
  }
}

function getEngine(dataDir: string): LoadedEngine {
  const hit = engineCache.get(dataDir)
  if (hit) return hit
  const manifest = JSON.parse(fs.readFileSync(path.join(dataDir, 'manifest.json'), 'utf8')) as Record<string, ManifestEntry>
  const bank = JSON.parse(new TextDecoder().decode(readCompressedPart(dataDir, manifest, 'bank_index.json'))) as Bank
  const detector = decodeDetector(readCompressedPart(dataDir, manifest, 'shared_detector.bin'))
  const loaded = { bank, detector }
  engineCache.set(dataDir, loaded)
  return loaded
}

// ---------------------------------------------------------------------------
// 输出脱敏：任何路径返回给调用方之前统一经过 sanitizeOutput
// ---------------------------------------------------------------------------
export function collectSecrets(value: unknown, acc: string[] = []): string[] {
  if (typeof value === 'string') {
    if (value.trim().length >= 4) acc.push(value)
  } else if (Array.isArray(value)) {
    for (const item of value) collectSecrets(item, acc)
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) collectSecrets(item, acc)
  }
  return acc
}

export function redactText(text: string, secrets: string[] = []): string {
  let out = text
  for (const secret of secrets) {
    if (!secret || secret.length < 4) continue
    out = out.split(secret).join('[REDACTED]')
    const escaped = JSON.stringify(secret).slice(1, -1)
    if (escaped && escaped !== secret) out = out.split(escaped).join('[REDACTED]')
  }
  return out.replace(SK_TOKEN_RE, '[REDACTED]').replace(BEARER_RE, 'Bearer [REDACTED]')
}

export function sanitizeOutput(value: unknown, secrets: string[] = []): unknown {
  const known = collectSecrets(value && typeof value === 'object' ? pickSecretFields(value) : null, [...secrets])
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') return redactText(v, known)
    if (Array.isArray(v)) return v.map(walk)
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {}
      for (const [k, item] of Object.entries(v as Record<string, unknown>)) {
        if (/^(?:apiKey|api_key|authorization|x-api-key|x-goog-api-key)$/i.test(k)) continue
        out[k] = walk(item)
      }
      return out
    }
    return v
  }
  return walk(value)
}

function pickSecretFields(v: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const k of ['apiKey', 'api_key']) if (typeof v[k] === 'string') out[k] = v[k]
  return out
}

export function describeError(error: unknown, secrets: string[] = []): { message: string; code?: string; httpStatus?: number } {
  const err = error as { message?: unknown; code?: unknown; httpStatus?: unknown } | null
  const raw = err && typeof err.message === 'string' ? err.message : String(error)
  const cleaned = redactRequestValues(redactText(raw, secrets), { apiKey: secrets[0] || '', headers: {} }).slice(0, 1000)
  return {
    message: cleaned,
    code: err && typeof err.code === 'string' ? err.code : undefined,
    httpStatus: err && typeof err.httpStatus === 'number' ? err.httpStatus : undefined,
  }
}

// ---------------------------------------------------------------------------
// 参数解析与校验
// ---------------------------------------------------------------------------
function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback
}

function clampInt(value: unknown, fallback: number, min: number, max: number, label: string): number {
  if (value === undefined || value === null || value === '') return fallback
  const n = Number(value)
  if (!Number.isInteger(n) || n < min || n > max) throw new AgentError(400, 'invalid_param', `${label} 必须是 ${min} 到 ${max} 之间的整数`)
  return n
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

export function validateBaseUrl(raw: unknown): string {
  const text = str(raw)
  if (!text) throw new AgentError(400, 'invalid_base_url', '缺少接口地址 baseUrl')
  let url: URL
  try { url = new URL(text) } catch { throw new AgentError(400, 'invalid_base_url', 'baseUrl 不是合法网址，例如 http://127.0.0.1:8000/v1 或 https://api.example.com/v1') }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new AgentError(400, 'invalid_base_url', 'baseUrl 只支持 http:// 或 https://')
  if (url.username || url.password) throw new AgentError(400, 'invalid_base_url', 'baseUrl 中不能包含用户名或密码，请使用 apiKey 参数')
  return text.replace(/\/+$/, '')
}

export function parseCustomHeaders(input: unknown): Record<string, string> {
  if (input === undefined || input === null || input === '') return {}
  let entries: [string, unknown][]
  if (typeof input === 'string') {
    entries = input.split(/\r?\n/).filter(line => line.trim()).map(line => {
      const i = line.indexOf(':')
      return [i < 1 ? '' : line.slice(0, i).trim(), line.slice(i + 1).trim()] as [string, unknown]
    })
  } else if (typeof input === 'object' && !Array.isArray(input)) {
    for (const key of Object.keys(input as Record<string, unknown>)) {
      if (SENSITIVE_HEADER_RE.test(key)) throw new AgentError(400, 'protected_header', '自定义请求头不能携带密钥类请求头（如 Authorization、x-api-key），请改用 apiKey 参数')
    }
    entries = Object.entries(input as Record<string, unknown>)
  } else {
    throw new AgentError(400, 'invalid_headers', 'customHeaders 必须是「名称: 值」多行文本或字符串键值对象')
  }
  try {
    return { ...headerOverrides(entries) }
  } catch (error) {
    const code = error instanceof Error ? error.message : ''
    if (code === 'protected_header') throw new AgentError(400, 'protected_header', '自定义请求头包含被保护的请求头（如 Authorization、Content-Type、Cookie 等），密钥请放在 apiKey 参数中')
    if (code === 'header_limit') throw new AgentError(400, 'header_limit', '自定义请求头数量或总大小超出限制（最多 16 个、共 8 KiB）')
    throw new AgentError(400, 'invalid_headers', '自定义请求头格式不正确（每行一个「名称: 值」，值为可打印字符）')
  }
}

// ---------------------------------------------------------------------------
// 本地离线打分与参考库查询（不访问任何外部网络）
// ---------------------------------------------------------------------------
function formatAnalysis(a: Analysis) {
  return {
    prediction: a.prediction,
    predictionName: a.prediction_name,
    familyPredictionName: a.family_prediction_name,
    probability: a.probability,
    decision: a.decision ?? null,
    usedOutputs: a.used_outputs,
    evidence: { label: a.evidence.label, reason: a.evidence.reason, insufficient: a.evidence.insufficient },
    topCandidates: a.results.slice(0, 10).map(r => ({
      model: r.model, displayName: r.display_name, family: r.family, score: r.score, probability: r.probability,
    })),
    diagnostics: a.diagnostics.map(d => ({
      index: d.index, parsedNumbers: d.parsed_numbers, minimumNumbers: d.minimum_numbers, accepted: d.accepted,
    })),
  }
}

export function analyzeReplies(ctx: EngineContext, input: unknown) {
  const obj = asRecord(input)
  const rawOutputs = obj.outputs
  if (!Array.isArray(rawOutputs) || rawOutputs.length < 1 || rawOutputs.length > 12) {
    throw new AgentError(400, 'invalid_param', 'outputs 必须是 1 到 12 条回答组成的数组，每项形如 { "text": "1, 2, 3...", "expected_count": 300 }')
  }
  const outputs: Output[] = rawOutputs.map((item, idx) => {
    const r = asRecord(item)
    const text = typeof r.text === 'string' ? r.text : ''
    if (!text.trim()) throw new AgentError(400, 'invalid_param', `第 ${idx + 1} 条回答 text 为空`)
    const expected = clampInt(r.expected_count, 300, 10, 10000, `第 ${idx + 1} 条 expected_count`)
    return { text, expected_count: expected }
  })
  const { bank, detector } = getEngine(ctx.dataDir)
  const analysis = analyzeSharedOutputs(outputs, bank, detector, { allowPartial: bool(obj.allowPartial, true) })
  return formatAnalysis(analysis)
}

export function listReferenceModels(ctx: EngineContext) {
  const { bank } = getEngine(ctx.dataDir)
  return {
    count: bank.models.length,
    builtAt: bank.built_at,
    models: bank.models.map(m => ({ id: m.id, displayName: m.display_name, family: m.family_name || m.family, responseCount: m.response_count })),
  }
}

// ---------------------------------------------------------------------------
// 联网能力：拉取模型列表、实时指纹检测（复用与桌面界面相同的 testApi + analyzeSharedOutputs）
// ---------------------------------------------------------------------------
function normalizeFormat(raw: unknown): ApiConfig['format'] {
  if (raw === undefined || raw === null || raw === '') return 'openai'
  if (!isApiFormat(raw)) throw new AgentError(400, 'invalid_param', 'format 只支持 openai（Chat Completions）、responses（Responses）、anthropic（Claude Messages）、gemini（Gemini）之一')
  return raw
}

function resolveApiKey(input: Record<string, unknown>): string {
  if (typeof input.apiKey === 'string' && input.apiKey.trim()) return input.apiKey.trim()
  if (typeof input.api_key === 'string' && input.api_key.trim()) return input.api_key.trim()
  if (process.env.DUBIAS_API_KEY && process.env.DUBIAS_API_KEY.trim()) return process.env.DUBIAS_API_KEY.trim()
  return ''
}

export async function listModels(ctx: EngineContext, input: unknown, signal?: AbortSignal) {
  const obj = asRecord(input)
  const customHeaders = parseCustomHeaders(obj.customHeaders ?? obj.headers)
  const apiKey = resolveApiKey(obj)
  const format = normalizeFormat(obj.format)
  const modelListConfig = { baseUrl: validateBaseUrl(obj.baseUrl), apiKey, format, headers: customHeaders }
  const transport: ModelsTransport = (url, cfg, sig, page) => {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (cfg.format === 'anthropic') {
      if (cfg.apiKey) headers['x-api-key'] = cfg.apiKey
      headers['anthropic-version'] = '2023-06-01'
    } else if (cfg.format === 'gemini') {
      if (cfg.apiKey) headers['x-goog-api-key'] = cfg.apiKey
    } else if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`
    for (const [k, v] of Object.entries(customHeaders)) headers[k] = v
    return fetch(modelsPageUrl(url, page), { method: 'GET', headers, signal: sig, redirect: 'error', credentials: 'omit', cache: 'no-store' })
  }
  try {
    const models = await fetchModelList(modelListConfig, transport, signal)
    return {
      count: models.length,
      models: models.map(m => ({ id: m.id, name: m.name, ownedBy: m.ownedBy, efforts: m.efforts, effortSource: m.effortSource })),
    }
  } catch (error) {
    const info = describeError(error, [apiKey, ...Object.values(customHeaders)])
    throw new AgentError(info.httpStatus && info.httpStatus >= 400 && info.httpStatus < 600 ? 502 : 502, info.code || 'upstream_error', info.message)
  }
}

interface ResolvedDetectSpec {
  config: ApiConfig
  customHeaders: Record<string, string>
  rounds: number
  timeoutMs: number
  allowPartial: boolean
  secrets: string[]
}

export interface DetectOverrides {
  baseUrl?: string
  model?: string
  apiKey?: string
  format?: string
  effort?: string
  serviceTier?: string
  stream?: boolean
  parallel?: boolean
  relaxed?: boolean
  customHeaders?: unknown
  rounds?: number
  timeoutMs?: number
  allowPartial?: boolean
}

export function resolveDetectSpec(base: Record<string, unknown>, overrides: Record<string, unknown> = {}): ResolvedDetectSpec {
  const merged: Record<string, unknown> = { ...base }
  for (const [k, v] of Object.entries(overrides)) if (v !== undefined) merged[k] = v
  const baseUrl = validateBaseUrl(merged.baseUrl)
  const model = str(merged.model)
  if (!model) throw new AgentError(400, 'invalid_param', '缺少模型名称 model')
  const apiKey = resolveApiKey(merged)
  const customHeaders = parseCustomHeaders(merged.customHeaders ?? merged.headers)
  const serviceTierRaw = merged.serviceTier === undefined || merged.serviceTier === null || merged.serviceTier === '' ? 'default' : merged.serviceTier
  if (!isServiceTier(serviceTierRaw)) throw new AgentError(400, 'invalid_param', 'serviceTier 取值不正确')
  const format = normalizeFormat(merged.format)
  const config: ApiConfig = {
    baseUrl,
    apiKey,
    model,
    format,
    effort: str(merged.effort, ''),
    serviceTier: serviceTierRaw,
    stream: bool(merged.stream, true),
    parallel: bool(merged.parallel, true),
    relaxed: bool(merged.relaxed, true),
    headers: customHeaders,
  }
  return {
    config,
    customHeaders,
    rounds: clampInt(merged.rounds, 1, 1, 5, 'rounds'),
    timeoutMs: clampInt(merged.timeoutMs, 180000, 10000, 600000, 'timeoutMs'),
    allowPartial: bool(merged.allowPartial, true),
    secrets: [apiKey, ...Object.values(customHeaders)].filter(Boolean),
  }
}

export async function detectModel(
  ctx: EngineContext,
  input: unknown,
  options: { signal?: AbortSignal; base?: Record<string, unknown>; onProgress?: (p: { round: number; rounds: number; completed: number; total: number; accepted: number }) => void } = {},
) {
  const obj = asRecord(input)
  const spec = resolveDetectSpec(options.base || {}, obj)
  const { bank, detector } = getEngine(ctx.dataDir)
  const customHeaders = spec.customHeaders
  const transport: CompletionTransport = (url, cfg, body, sig) => {
    const stream = cfg.format === 'gemini' ? cfg.stream ?? true : Boolean(body.stream)
    const headers: Record<string, string> = { ...completionHeaders(cfg, cfg.apiKey, stream) }
    if (isOpenCodeUrl(url)) headers['x-opencode-session'] = openCodeSessionId()
    for (const [k, v] of Object.entries(customHeaders)) headers[k] = v
    const payload: Record<string, unknown> = { ...body }
    if (cfg.format === 'responses') delete payload.max_output_tokens
    else if (cfg.format === 'openai') {
      delete payload.max_tokens
    }
    return fetch(url, {
      method: 'POST', headers, body: JSON.stringify(payload), signal: sig,
      redirect: 'error', credentials: 'omit', cache: 'no-store',
    })
  }

  const startedAt = Date.now()
  const roundsResult: ReturnType<typeof formatAnalysis>[] = []
  for (let round = 1; round <= spec.rounds; round++) {
    if (options.signal?.aborted) throw new AgentError(499, 'aborted', '检测已取消')
    const timeoutSignal = AbortSignal.timeout(spec.timeoutMs)
    const signal = options.signal ? AbortSignal.any([options.signal, timeoutSignal]) : timeoutSignal
    const challenges = generateChallenges(3)
    let lastProgress = { completed: 0, total: 3, accepted: 0 }
    try {
      const outputs = await testApi(spec.config, challenges, (p) => {
        lastProgress = { completed: p.completed, total: p.total, accepted: p.accepted }
        options.onProgress?.({ round, rounds: spec.rounds, ...lastProgress })
      }, signal, transport)
      const analysis = analyzeSharedOutputs(outputs, bank, detector, { allowPartial: spec.allowPartial })
      roundsResult.push(formatAnalysis(analysis))
    } catch (error) {
      if (options.signal?.aborted) throw new AgentError(499, 'aborted', '检测已取消')
      const info = describeError(error, spec.secrets)
      const suffix = spec.rounds > 1 ? `（第 ${round} 轮，已完成 ${lastProgress.completed}/${lastProgress.total}）` : ''
      throw new AgentError(info.httpStatus ? 502 : 502, info.code || 'detect_failed', `${info.message}${suffix}`)
    }
  }
  const topFirst = roundsResult.map(r => r.predictionName || r.prediction).filter(Boolean)
  const votes = new Map<string, number>()
  for (const name of topFirst) votes.set(name, (votes.get(name) || 0) + 1)
  const topVote = [...votes.entries()].sort((a, b) => b[1] - a[1])[0]
  return {
    model: spec.config.model,
    format: spec.config.format,
    roundsCompleted: roundsResult.length,
    durationMs: Date.now() - startedAt,
    summary: {
      topPrediction: topFirst[0] ?? null,
      consensusPrediction: topVote ? topVote[0] : null,
      consensusRounds: topVote ? topVote[1] : 0,
      consistent: spec.rounds === 1 ? null : votes.size === 1,
    },
    ...(spec.rounds === 1 ? { analysis: roundsResult[0] } : { rounds: roundsResult }),
    note: '结果为内置参考型号库内的相似度排名，供排查参考，不构成唯一结论；内置库未收录的型号不会出现在候选中。',
  }
}

// ---------------------------------------------------------------------------
// 命名配置档案（持久化到磁盘，但强制绝不保存 apiKey 或任何密钥请求头）
// ---------------------------------------------------------------------------
export interface StoredProfile {
  name: string
  baseUrl: string
  model: string
  format: string
  effort: string
  serviceTier: string
  stream: boolean
  parallel: boolean
  relaxed: boolean
  customHeaders: Record<string, string>
  updatedAt: string
}

export function readProfilesFile(storeDir: string): StoredProfile[] {
  const file = path.join(storeDir, PROFILES_FILE)
  if (!fs.existsSync(file)) return []
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (!parsed || !Array.isArray(parsed.profiles)) return []
    return parsed.profiles.filter((p: unknown) => p && typeof (p as StoredProfile).name === 'string')
  } catch {
    return []
  }
}

function writeProfilesFile(storeDir: string, profiles: StoredProfile[]) {
  fs.mkdirSync(storeDir, { recursive: true })
  const file = path.join(storeDir, PROFILES_FILE)
  const tmp = `${file}.${process.pid}.tmp`
  fs.writeFileSync(tmp, JSON.stringify({ version: 1, profiles }, null, 2), { encoding: 'utf8', mode: 0o600 })
  fs.renameSync(tmp, file)
}

export function listProfiles(ctx: EngineContext) {
  return { profiles: readProfilesFile(ctx.storeDir), note: '此处只保存接口地址、模型名与非敏感参数；API Key 永不写入档案文件。' }
}

export function saveProfile(ctx: EngineContext, input: unknown) {
  const obj = asRecord(input)
  const name = str(obj.name)
  if (!name || name.length > 60 || /[\x00-\x1f]/.test(name)) throw new AgentError(400, 'invalid_param', '配置名称 name 必填，长度 1 到 60 个字符')
  const hadApiKey = Boolean(str(obj.apiKey) || str(obj.api_key))
  const profile: StoredProfile = {
    name,
    baseUrl: validateBaseUrl(obj.baseUrl),
    model: str(obj.model),
    format: normalizeFormat(obj.format),
    effort: str(obj.effort, ''),
    serviceTier: isServiceTier(obj.serviceTier) ? obj.serviceTier : 'default',
    stream: bool(obj.stream, true),
    parallel: bool(obj.parallel, true),
    relaxed: bool(obj.relaxed, true),
    customHeaders: parseCustomHeaders(obj.customHeaders ?? obj.headers),
    updatedAt: new Date().toISOString(),
  }
  const profiles = readProfilesFile(ctx.storeDir).filter(p => p.name !== name)
  profiles.push(profile)
  writeProfilesFile(ctx.storeDir, profiles)
  // 写完后做一次自检：档案文件内容绝不能包含本次传入的 apiKey
  const onDisk = fs.readFileSync(path.join(ctx.storeDir, PROFILES_FILE), 'utf8')
  const incomingKey = str(obj.apiKey) || str(obj.api_key)
  if (incomingKey && onDisk.includes(incomingKey)) {
    throw new AgentError(500, 'key_persistence_guard', '内部保护触发：拒绝将 API Key 写入档案文件')
  }
  return { saved: profile, apiKeyStored: false, note: hadApiKey ? '你传入的 apiKey 已被忽略，没有写入磁盘。调用检测时请当次传 apiKey 或设置环境变量 DUBIAS_API_KEY。' : '配置已保存（不含 API Key）。' }
}

export function deleteProfile(ctx: EngineContext, input: unknown) {
  const name = str(asRecord(input).name)
  if (!name) throw new AgentError(400, 'invalid_param', '缺少要删除的配置名称 name')
  const before = readProfilesFile(ctx.storeDir)
  const after = before.filter(p => p.name !== name)
  writeProfilesFile(ctx.storeDir, after)
  return { deleted: before.length !== after.length, name }
}

export function getProfileBase(ctx: EngineContext, name: unknown): Record<string, unknown> {
  const target = str(name)
  const found = readProfilesFile(ctx.storeDir).find(p => p.name === target)
  if (!found) throw new AgentError(404, 'profile_not_found', `未找到名为「${target}」的配置档案`)
  return { ...found }
}

export function resolveStoreDirForDesktop(userDataPath: string): string {
  return path.resolve(userDataPath)
}
