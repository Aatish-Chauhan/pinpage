export type Theme = 'dark' | 'light'

const STORAGE_KEY = 'pinpage.theme'

export function loadTheme(): Theme {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark' // storage blocked: default
  }
}

// The light tokens in index.css apply when <html> has the `light` class.
export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('light', theme === 'light')
}

export function saveTheme(theme: Theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // storage full or blocked: the choice just won't be remembered
  }
}
