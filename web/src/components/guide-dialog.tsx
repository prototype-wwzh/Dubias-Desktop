import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useI18n } from '@/i18n'
import { plainText } from '@/plain'
import { loadBank } from '@/lib/static-data'

const GUIDE_SEEN_KEY = 'dubias-guide-seen-v1'

/** 是否已经看过新手指引（看过之后首次启动不再自动弹出，但随时可从右上角重新打开）。 */
export function guideSeen(): boolean {
  try {
    return localStorage.getItem(GUIDE_SEEN_KEY) !== null
  } catch {
    return false
  }
}

function markGuideSeen() {
  try {
    localStorage.setItem(GUIDE_SEEN_KEY, String(Date.now()))
  } catch {
    /* 存储不可用时本次运行内记住即可 */
  }
}

/** 新手指引：首次使用须知确认后自动出现一次，之后从顶栏「新手指引」按钮随时打开。 */
export function GuideDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { locale } = useI18n()
  const [modelCount, setModelCount] = useState(90)
  const text = plainText(locale, modelCount)
  const titleRef = useRef<HTMLHeadingElement>(null)

  // 新手指引在 BankBoundary 之外渲染，单独读取已缓存的型号清单来填实际型号数。
  useEffect(() => {
    let alive = true
    loadBank().then(bank => { if (alive) setModelCount(bank.models.length) }).catch(() => {})
    return () => { alive = false }
  }, [])

  const close = () => {
    markGuideSeen()
    onOpenChange(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={next => {
        if (!next) markGuideSeen()
        onOpenChange(next)
      }}
    >
      <DialogContent initialFocus={titleRef} className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-2xl">
        <DialogHeader className="shrink-0">
          <DialogTitle ref={titleRef} tabIndex={-1}>
            {text.guideTitle}
          </DialogTitle>
          <DialogDescription>{text.guideIntro}</DialogDescription>
        </DialogHeader>
        <div className="-m-1 flex min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain p-1">
          {text.guideSteps.map((step, index) => (
            <section key={step.title} className="flex gap-3 rounded-xl border border-border/70 bg-muted/30 p-4">
              <span className="fp-guide-step" aria-hidden="true">
                {index + 1}
              </span>
              <div className="min-w-0 space-y-1.5">
                <h3 className="text-card-title">{step.title}</h3>
                {step.lines.map(line => (
                  <p key={line} className="text-body text-muted-foreground">
                    {line}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>
        <DialogFooter className="shrink-0 items-center gap-3 sm:justify-between">
          <p className="text-meta text-muted-foreground">{text.guideFootnote}</p>
          <Button onClick={close}>{text.guideStart}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
