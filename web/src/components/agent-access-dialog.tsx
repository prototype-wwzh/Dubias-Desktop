import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useI18n } from '@/i18n'
import { native, type AgentApiInfo } from '@/lib/desktop'

const COPY = {
  zh: {
    title: 'Agent 接入（MCP / 本地 API）',
    desc: '让 AI 助手（如 WorkBuddy、Claude、Cursor）或其他软件自动调用模型检测能力。',
    httpTitle: '方式一：本地 HTTP API（供其他软件调用）',
    httpNote: '只在你的电脑内部开放（127.0.0.1），其他电脑无法连接。调用时必须在请求头携带 Bearer 令牌，软件不会通过接口读出你的 API Key。',
    statusOn: '运行中', statusOff: '未启动', urlLabel: '接口地址', tokenLabel: '访问令牌',
    show: '显示', hide: '隐藏', copy: '复制', copied: '已复制',
    mcpTitle: '方式二：MCP（供 AI Agent 接入，推荐）',
    mcpNote: '把下面这段合并进 AI 客户端的 MCP 配置文件后重启客户端即可。MCP 独立运行，不需要打开本软件窗口，直接使用本软件自带运行时（无需另装 Node.js），也不会把密钥写入文件。',
    endpointsTitle: '常用本地 HTTP 接口一览',
    endpoints: [
      'POST /v1/analyze — 纯本地离线给已有回答打分（不花接口费用）',
      'POST /v1/detect — 自动取样检测（可传 desktopProfileId 借用软件里已保存的预设，密钥不出本进程）',
      'GET /v1/tasks/{id} — 查询异步检测进度与结果；POST /v1/tasks/{id}/cancel 取消',
      'POST /v1/models — 拉取指定接口的可用模型列表',
      'GET/POST /v1/profiles — 管理非敏感配置档案（永不保存 API Key）',
      'GET /v1/desktop-profiles — 查看软件已保存预设（返回时已自动隐去密钥）',
    ],
    safeNote: '安全说明：令牌只保存在你本机的用户数据目录中；API Key 只在你发起单次检测时临时使用，不会写进代码、安装包或配置档案文件。',
    close: '关闭',
  },
  zhHant: {
    title: 'Agent 接入（MCP / 本地 API）',
    desc: '讓 AI 助手（如 WorkBuddy、Claude、Cursor）或其他軟件自動調用模型檢測能力。',
    httpTitle: '方式一：本地 HTTP API（供其他軟件調用）',
    httpNote: '只在你的電腦內部開放（127.0.0.1），其他電腦無法連接。調用時必須在請求標頭攜帶 Bearer 令牌，軟件不會透過接口讀出你的 API Key。',
    statusOn: '運作中', statusOff: '未啟動', urlLabel: '接口地址', tokenLabel: '訪問令牌',
    show: '顯示', hide: '隱藏', copy: '複製', copied: '已複製',
    mcpTitle: '方式二：MCP（供 AI Agent 接入，推薦）',
    mcpNote: '把下面這段合併進 AI 客戶端的 MCP 配置檔案後重新啟動客戶端即可。MCP 獨立運作，不需要開啟本軟件視窗，直接使用本軟件自帶執行環境（無需另裝 Node.js），也不會把金鑰寫入檔案。',
    endpointsTitle: '常用本地 HTTP 接口一覽',
    endpoints: [
      'POST /v1/analyze — 純本地離線給已有回答打分（不花接口費用）',
      'POST /v1/detect — 自動取樣檢測（可傳 desktopProfileId 借用軟件裡已保存的預設，金鑰不出本進程）',
      'GET /v1/tasks/{id} — 查詢非同步檢測進度與結果；POST /v1/tasks/{id}/cancel 取消',
      'POST /v1/models — 拉取指定接口的可用模型列表',
      'GET/POST /v1/profiles — 管理非敏感配置檔案（永不保存 API Key）',
      'GET /v1/desktop-profiles — 查看軟件已保存預設（返回時已自動隱去金鑰）',
    ],
    safeNote: '安全說明：令牌只保存在你本機的用戶資料目錄中；API Key 只在你發起單次檢測時臨時使用，不會寫進代碼、安裝包或配置檔案。',
    close: '關閉',
  },
  en: {
    title: 'Agent Access (MCP / Local API)',
    desc: 'Let AI assistants (WorkBuddy, Claude, Cursor) or other apps run model fingerprint checks.',
    httpTitle: 'Option 1: Local HTTP API (for other software)',
    httpNote: 'Listens on 127.0.0.1 only. Every request needs a Bearer token. Stored API keys are never returned by the API.',
    statusOn: 'Running', statusOff: 'Stopped', urlLabel: 'Base URL', tokenLabel: 'Access token',
    show: 'Show', hide: 'Hide', copy: 'Copy', copied: 'Copied',
    mcpTitle: 'Option 2: MCP (for AI agents, recommended)',
    mcpNote: 'Merge this snippet into your MCP client config and restart the client. MCP runs standalone (no window needed) using the bundled runtime — no Node.js install or on-disk keys required.',
    endpointsTitle: 'Common local HTTP endpoints',
    endpoints: [
      'POST /v1/analyze — Offline fingerprint scoring for saved replies (no API cost)',
      'POST /v1/detect — Live detection (supports desktopProfileId to reuse saved presets without exposing keys)',
      'GET /v1/tasks/{id} — Poll task status; POST /v1/tasks/{id}/cancel to cancel',
      'POST /v1/models — List models exposed by an API endpoint',
      'GET/POST /v1/profiles — Manage non-secret presets (API keys are never saved)',
      'GET /v1/desktop-profiles — List saved desktop presets (redacted, no keys)',
    ],
    safeNote: 'Security: tokens stay in your local user data directory. API keys are only used in memory for the requests you make.',
    close: 'Close',
  },
}

export function AgentAccessDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { locale } = useI18n()
  const text = locale === 'zh' ? COPY.zh : locale === 'zh-Hant' ? COPY.zhHant : COPY.en
  const titleRef = useRef<HTMLHeadingElement>(null)
  const [info, setInfo] = useState<AgentApiInfo | null>(null)
  const [showToken, setShowToken] = useState(false)
  const [copiedKey, setCopiedKey] = useState('')

  useEffect(() => {
    if (!open) return
    setShowToken(false)
    setCopiedKey('')
    let alive = true
    void native?.agentApiInfo().then(value => { if (alive) setInfo(value) }).catch(() => {})
    return () => { alive = false }
  }, [open])

  const copy = async (key: string, value: string) => {
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(current => (current === key ? '' : current)), 1600)
    } catch { /* 剪贴板不可用时文本本身可选中复制 */ }
  }

  const mcpJson = info ? JSON.stringify(info.mcpConfig, null, 2) : ''
  const maskedToken = info?.token ? '•'.repeat(24) : ''

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent initialFocus={titleRef} className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-2xl">
        <DialogHeader className="shrink-0">
          <DialogTitle ref={titleRef} tabIndex={-1}>{text.title}</DialogTitle>
          <DialogDescription>{text.desc}</DialogDescription>
        </DialogHeader>
        <div className="-m-1 flex min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain p-1">
          <section className="space-y-2 rounded-xl border border-border/70 bg-muted/30 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-card-title">{text.httpTitle}</h3>
              <span className="inline-flex items-center gap-1.5 text-meta">
                <span className={`inline-block size-2 rounded-full ${info?.running ? 'bg-emerald-500' : 'bg-muted-foreground/40'}`} aria-hidden="true" />
                {info?.running ? text.statusOn : text.statusOff}
              </span>
            </div>
            <p className="text-body text-muted-foreground">{text.httpNote}</p>
            <div className="flex flex-wrap items-center gap-2 text-body">
              <span className="text-muted-foreground">{text.urlLabel}：</span>
              <code className="min-w-0 break-all rounded bg-background px-2 py-1 font-mono text-xs">{info?.url || '-'}</code>
              <Button size="sm" variant="outline" disabled={!info?.url} onClick={() => void copy('url', info?.url || '')}>
                {copiedKey === 'url' ? text.copied : text.copy}
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-body">
              <span className="text-muted-foreground">{text.tokenLabel}：</span>
              <code data-testid="agent-token-value" className="max-w-full break-all rounded bg-background px-2 py-1 font-mono text-xs">
                {showToken ? info?.token || '-' : maskedToken || '-'}
              </code>
              <Button size="sm" variant="outline" disabled={!info?.token} onClick={() => setShowToken(v => !v)}>
                {showToken ? text.hide : text.show}
              </Button>
              <Button size="sm" variant="outline" disabled={!info?.token} onClick={() => void copy('token', info?.token || '')}>
                {copiedKey === 'token' ? text.copied : text.copy}
              </Button>
            </div>
          </section>

          <section className="space-y-2 rounded-xl border border-border/70 bg-muted/30 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-card-title">{text.mcpTitle}</h3>
              <Button size="sm" variant="outline" disabled={!mcpJson} onClick={() => void copy('mcp', mcpJson)}>
                {copiedKey === 'mcp' ? text.copied : text.copy}
              </Button>
            </div>
            <p className="text-body text-muted-foreground">{text.mcpNote}</p>
            <pre data-testid="mcp-config-json" className="max-h-56 overflow-y-auto whitespace-pre-wrap break-all rounded-lg border border-border/60 bg-background p-3 font-mono text-xs leading-relaxed">{mcpJson}</pre>
          </section>

          <section className="space-y-1.5 rounded-xl border border-border/70 bg-muted/30 p-4">
            <h3 className="text-card-title">{text.endpointsTitle}</h3>
            {text.endpoints.map(line => (
              <p key={line} className="text-meta text-muted-foreground">{line}</p>
            ))}
          </section>
        </div>
        <DialogFooter className="shrink-0 items-center gap-3 sm:justify-between">
          <p className="max-w-md text-meta text-muted-foreground">{text.safeNote}</p>
          <Button onClick={() => onOpenChange(false)}>{text.close}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
