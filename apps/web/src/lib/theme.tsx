import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { meApi } from './api'
import { useAuth } from './auth'
import { makePalette, MARGIN_COLORS, isHexColor, type Palette, type ThemeColors } from './color'

export type ThemePresetId = 'margin' | 'sandstone' | 'macaron' | 'dusk' | 'neon' | 'custom'

export type ThemePreset = {
  id: ThemePresetId
  colors: ThemeColors
}

// 4 套参考配色 + 原味默认；第 4 色（最深）= 连接线。
export const THEME_PRESETS: ThemePreset[] = [
  { id: 'margin', colors: MARGIN_COLORS },
  { id: 'sandstone', colors: ['#7A675F', '#74ABA0', '#E67F96', '#472C30'] },
  { id: 'macaron', colors: ['#B4CCD2', '#F0DC84', '#F7F7E0', '#79A3CE'] },
  { id: 'dusk', colors: ['#595082', '#F8C662', '#41644A', '#2C263F'] },
  { id: 'neon', colors: ['#F4B4CF', '#B1CD5B', '#983C5B', '#070880'] },
]

const STORAGE_KEY = 'margin.theme'

type StoredTheme = {
  preset: string
  colors: ThemeColors
}

const DEFAULT_THEME: StoredTheme = { preset: 'margin', colors: MARGIN_COLORS }

function isThemeColors(value: unknown): value is ThemeColors {
  return Array.isArray(value) && value.length === 4 && value.every(isHexColor)
}

function readStored(): StoredTheme | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredTheme>
    if (!isThemeColors(parsed.colors)) return null
    return {
      preset: typeof parsed.preset === 'string' ? parsed.preset : 'custom',
      colors: parsed.colors,
    }
  } catch {
    return null
  }
}

function presetColors(id: string): ThemeColors | null {
  return THEME_PRESETS.find((preset) => preset.id === id)?.colors ?? null
}

type ThemeContextValue = {
  preset: string
  colors: ThemeColors
  palette: Palette
  setPreset: (id: ThemePresetId) => void
  setColors: (colors: ThemeColors) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { status, user, updateUser } = useAuth()
  const [theme, setTheme] = useState<StoredTheme>(() => readStored() ?? DEFAULT_THEME)

  const palette = useMemo(() => makePalette(theme.colors), [theme.colors])

  // 全站强调色跟随：写入 <html> 内联变量，覆盖 home.css / spec.css 的 :root。
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--thread', palette.line)
    root.style.setProperty('--cobalt', palette.line)
    root.style.setProperty('--cyan', palette.line)
    root.style.setProperty('--mint', palette.line)
    root.style.setProperty('--cyan-bright', palette.bright)
  }, [palette])

  // 本地持久化
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(theme))
    } catch {
      // 忽略存储失败。
    }
  }, [theme])

  // 登录后采用服务端主题（跨设备同步）；无变化则跳过避免循环。
  useEffect(() => {
    if (status !== 'authenticated' || !user) return
    const remote = user.theme
    if (!remote || !isThemeColors(remote.colors)) return
    const remotePreset = typeof remote.preset === 'string' ? remote.preset : 'custom'
    const remoteColors = remote.colors
    setTheme((current) => {
      const same =
        current.preset === remotePreset &&
        current.colors.every((color, i) => color.toLowerCase() === remoteColors[i].toLowerCase())
      return same ? current : { preset: remotePreset, colors: remoteColors }
    })
  }, [status, user])

  const sync = useCallback(
    (next: StoredTheme) => {
      if (status !== 'authenticated') return
      meApi
        .update({ theme: { preset: next.preset, colors: next.colors } })
        .then((updated) => updateUser(updated))
        .catch(() => {
          // 本地已生效；服务端写入失败下次再同步。
        })
    },
    [status, updateUser],
  )

  const setPreset = useCallback(
    (id: ThemePresetId) => {
      const colors = presetColors(id)
      if (!colors) return
      const next: StoredTheme = { preset: id, colors }
      setTheme(next)
      sync(next)
    },
    [sync],
  )

  const setColors = useCallback(
    (colors: ThemeColors) => {
      const next: StoredTheme = { preset: 'custom', colors }
      setTheme(next)
      sync(next)
    },
    [sync],
  )

  const value = useMemo<ThemeContextValue>(
    () => ({ preset: theme.preset, colors: theme.colors, palette, setPreset, setColors }),
    [theme.preset, theme.colors, palette, setPreset, setColors],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within ThemeProvider')
  return context
}
