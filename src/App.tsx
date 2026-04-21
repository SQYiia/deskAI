import { useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import i18n from './i18n'
import { useSettingsStore } from './stores/settingsStore'
import FloatingBall from './pages/FloatingBall'
import ChatWindow from './pages/ChatWindow'
import Settings from './pages/Settings'

function App() {
  const location = useLocation()
  const { theme } = useSettingsStore()

  // 根据路由动态设置背景色
  useEffect(() => {
    const isFloating = location.pathname === '/floating'
    document.body.style.backgroundColor = isFloating ? 'transparent' : 'var(--bg-primary)'
    document.documentElement.style.backgroundColor = isFloating ? 'transparent' : 'var(--bg-primary)'
  }, [location.pathname])

  // 应用主题
  useEffect(() => {
    if (theme === 'system') {
      document.documentElement.setAttribute('data-theme', 'system')
    } else {
      document.documentElement.setAttribute('data-theme', theme)
    }
  }, [theme])

  // 系统主题变化监听（当 theme === 'system' 时）
  useEffect(() => {
    if (theme !== 'system') return
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => {
      // 强制重渲染，CSS 变量会自动切换
      document.documentElement.setAttribute('data-theme', 'system')
    }
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [theme])

  // 监听其他窗口的主题变化事件
  useEffect(() => {
    let unlistenFn: (() => void) | null = null

    const setupThemeListener = async () => {
      try {
        const { listen } = await import('@tauri-apps/api/event')
        const unlisten = await listen('theme-changed', (event: any) => {
          const newTheme = event.payload.theme
          useSettingsStore.setState({ theme: newTheme })
          document.documentElement.setAttribute('data-theme', newTheme === 'system' ? 'system' : newTheme)
        })
        unlistenFn = unlisten
      } catch (error) {
        console.error('Failed to setup theme listener:', error)
      }
    }

    setupThemeListener()

    return () => {
      if (unlistenFn) unlistenFn()
    }
  }, [])

  // 监听其他窗口的设置变化事件（providers、defaultModel 等）
  useEffect(() => {
    let unlistenFn: (() => void) | null = null

    const setupSettingsListener = async () => {
      try {
        const { listen } = await import('@tauri-apps/api/event')
        const unlisten = await listen('settings-changed', (event: any) => {
          const { providers, defaultProviderId, defaultModel } = event.payload
          useSettingsStore.setState({
            providers,
            defaultProviderId,
            defaultModel,
          })
        })
        unlistenFn = unlisten
      } catch (error) {
        console.error('Failed to setup settings listener:', error)
      }
    }

    setupSettingsListener()

    return () => {
      if (unlistenFn) unlistenFn()
    }
  }, [])

  // 初始化语言设置
  useEffect(() => {
    const initLanguage = async () => {
      const { hasLoaded, loadSettings } = useSettingsStore.getState()

      // 如果设置还未加载，先加载设置
      if (!hasLoaded) {
        await loadSettings()
      }

      // 获取最新的语言设置
      const currentLanguage = useSettingsStore.getState().language

      // 如果 i18n 当前语言与设置不同，则切换
      if (currentLanguage && i18n.language !== currentLanguage) {
        i18n.changeLanguage(currentLanguage)
      }
    }

    initLanguage()
  }, [])

  return (
    <Routes>
      <Route path="/floating" element={<FloatingBall />} />
      <Route path="/chat" element={<ChatWindow />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="/" element={<FloatingBall />} />
    </Routes>
  )
}

export default App
