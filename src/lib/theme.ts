export type Theme = 'light' | 'dark'

const THEME_KEY = 'codetools-theme'

export function readTheme(): Theme {
  const current = document.documentElement.dataset.theme
  if (current === 'dark' || current === 'light') return current
  return 'light'
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  localStorage.setItem(THEME_KEY, theme)
  const color = theme === 'dark' ? '#0b1211' : '#dce8e4'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color)
}
