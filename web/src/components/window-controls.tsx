import { useEffect, useState } from 'react'
import { useI18n } from '@/i18n'
import { native } from '@/lib/desktop'

/**
 * 自绘窗口控制按钮（最小化 / 最大化或还原 / 关闭）。
 * 与页面内容处于同一绘制层：提示气泡、下拉菜单、对话框都可以正常浮在按钮之上，
 * 不再像系统标题栏覆盖层那样永远压在所有界面元素上面。
 */
export function WindowControls() {
  const { locale } = useI18n()
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    const controls = native?.windowControls
    if (!controls) return
    let alive = true
    controls.isMaximized().then(value => { if (alive) setMaximized(Boolean(value)) }).catch(() => {})
    const unsubscribe = controls.onMaximizeChange(next => { if (alive) setMaximized(next) })
    return () => {
      alive = false
      unsubscribe()
    }
  }, [])

  if (!native?.windowControls) return null

  const labels = locale === 'zh'
    ? { group: '窗口控制', minimize: '最小化', maximize: maximized ? '向下还原' : '最大化', close: '关闭窗口' }
    : locale === 'zh-Hant'
      ? { group: '視窗控制', minimize: '最小化', maximize: maximized ? '向下還原' : '最大化', close: '關閉視窗' }
      : { group: 'Window controls', minimize: 'Minimize', maximize: maximized ? 'Restore' : 'Maximize', close: 'Close' }

  return (
    <div className="fp-window-controls" role="group" aria-label={labels.group}>
      <button type="button" className="fp-window-control" data-action="minimize" aria-label={labels.minimize} title={labels.minimize} onClick={() => native?.windowControls.minimize()}>
        <svg viewBox="0 0 10 10" aria-hidden="true">
          <path d="M0 5h10" shapeRendering="crispEdges" />
        </svg>
      </button>
      <button type="button" className="fp-window-control" data-action="maximize" aria-label={labels.maximize} title={labels.maximize} onClick={() => native?.windowControls.toggleMaximize()}>
        {maximized ? (
          <svg viewBox="0 0 10 10" aria-hidden="true">
            <path d="M2.5 2.5V0.5h7v7h-2" />
            <path d="M0.5 2.5h7v7h-7z" shapeRendering="crispEdges" />
          </svg>
        ) : (
          <svg viewBox="0 0 10 10" aria-hidden="true">
            <path d="M0.5 0.5h9v9h-9z" shapeRendering="crispEdges" />
          </svg>
        )}
      </button>
      <button type="button" className="fp-window-control" data-action="close" aria-label={labels.close} title={labels.close} onClick={() => native?.windowControls.close()}>
        <svg viewBox="0 0 10 10" aria-hidden="true">
          <path d="M1 1l8 8M9 1l-8 8" />
        </svg>
      </button>
    </div>
  )
}
