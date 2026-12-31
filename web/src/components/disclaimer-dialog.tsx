import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useI18n } from '@/i18n'
import { zhDisclaimerCheck } from '@/i18n/messages'

/**
 * 桌面版首次启动的使用须知：保留网页版的全部声明要点，但把逐题测验简化为一次确认，
 * 减少首次使用时的摩擦；必须明确点击按钮才会关闭。
 */
const ACCEPTED_KEY = 'fp-disclaimer-v1'
const ZH_ACCEPTED_KEY = 'fp-disclaimer-zh-v2'

function accepted(key: string) {
  try {
    return localStorage.getItem(key) !== null
  } catch {
    return false
  }
}

/** 是否已经确认过使用须知（用于决定首次启动时何时接着展示新手指引）。 */
export function disclaimerAccepted() {
  return accepted(ACCEPTED_KEY) && accepted(ZH_ACCEPTED_KEY)
}

export function DisclaimerDialog({ onAccepted }: { onAccepted?: () => void }) {
  const { t, locale } = useI18n()
  const [acknowledged, setAcknowledged] = useState(() => accepted(ACCEPTED_KEY) && accepted(ZH_ACCEPTED_KEY))
  const titleRef = useRef<HTMLHeadingElement>(null)

  const accept = () => {
    setAcknowledged(true)
    try {
      const timestamp = String(Date.now())
      localStorage.setItem(ZH_ACCEPTED_KEY, timestamp)
      localStorage.setItem(ACCEPTED_KEY, timestamp)
    } catch {
      /* 存储不可用时本次运行内记住确认状态 */
    }
    onAccepted?.()
  }

  return (
    <Dialog open={!acknowledged} onOpenChange={() => { /* 必须点击确认按钮才能关闭 */ }}>
      <DialogContent showCloseButton={false} initialFocus={titleRef} className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-lg">
        <DialogHeader className="shrink-0">
          <DialogTitle ref={titleRef} tabIndex={-1}>
            {t('disclaimer.title')}
          </DialogTitle>
          <DialogDescription>{t('disclaimer.intro')}</DialogDescription>
        </DialogHeader>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-body">
          <li>{t('disclaimer.reference')}</li>
          <li>{t('disclaimer.providers')}</li>
          <li>{t('disclaimer.liability')}</li>
        </ul>
        <DialogFooter className="shrink-0">
          <Button onClick={accept}>{locale === 'zh' ? zhDisclaimerCheck.accept : t('disclaimer.accept')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
