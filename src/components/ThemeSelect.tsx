import { useState, type ReactElement } from 'react'
import { readTheme, setTheme, type Theme, type ThemeOptions } from '../theme.js'
import { classNames } from '../internal/markup.js'

export interface ThemeSelectProps extends ThemeOptions {
  /** 選單的無障礙名稱 */
  label?: string
  /** 三個選項的文字 */
  optionLabels?: Record<Theme, string>
  className?: string
  onChange?: (theme: Theme) => void
}

const THEMES: readonly Theme[] = ['auto', 'light', 'dark']
const OPTION_LABELS: Record<Theme, string> = { auto: '自動', light: '淺色', dark: '深色' }

/** 配色切換（自動／淺色／深色）。外觀吃 tokens，展開的原生選單由 color-scheme 跟著變。 */
export function ThemeSelect({ label = '配色', optionLabels = OPTION_LABELS, className, onChange, ...options }: ThemeSelectProps): ReactElement {
  const [theme, setCurrent] = useState<Theme>(readTheme)
  return (
    <select
      className={classNames('ui-select', className)}
      aria-label={label}
      value={theme}
      onChange={(e) => {
        const next = e.target.value as Theme
        setTheme(next, options)
        setCurrent(next)
        onChange?.(next)
      }}
    >
      {THEMES.map((value) => (
        <option key={value} value={value}>
          {optionLabels[value]}
        </option>
      ))}
    </select>
  )
}
