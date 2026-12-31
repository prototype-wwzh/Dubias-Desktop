// 首屏渲染前应用主题，避免深色模式下闪白。独立文件而非内联脚本，便于使用严格的 CSP。
;(() => {
  let theme = 'system'
  try {
    theme = localStorage.getItem('fp-theme') || 'system'
  } catch {}
  const dark = theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
})()
