import { create } from 'zustand'
import { appDataDir } from '@tauri-apps/api/path'
import { readTextFile, writeTextFile, exists, mkdir } from '@tauri-apps/plugin-fs'

export interface ModelProvider {
  id: string
  name: string
  baseUrl: string
  apiKey: string
  models: string[]
  isDefault: boolean
}

export interface Settings {
  // 通用设置
  theme: 'dark' | 'light' | 'system'
  language: 'zh' | 'en'
  autoStart: boolean

  // 模型设置
  providers: ModelProvider[]
  defaultProviderId: string | null
  defaultModel: string | null

  // 模型参数默认值
  temperature: number
  maxTokens: number
  topP: number

  // 快捷键
  globalShortcut: string

  // 网络
  proxyEnabled: boolean
  proxyType: 'http' | 'socks5'
  proxyHost: string
  proxyPort: number

  // 导出设置
  exportPath: string
}

const defaultProviders: Partial<ModelProvider>[] = [
  {
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-3.5-turbo'],
  },
  {
    name: 'Anthropic (兼容)',
    baseUrl: 'https://api.anthropic.com',
    models: ['claude-3-5-sonnet-20241022'],
  },
  {
    name: 'Ollama (本地)',
    baseUrl: 'http://localhost:11434',
    models: ['llama3', 'qwen2'],
  },
]

const generateId = () => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

const createDefaultProviders = (): ModelProvider[] => {
  return defaultProviders.map((p, index) => ({
    id: generateId(),
    name: p.name || '',
    baseUrl: p.baseUrl || '',
    apiKey: '',
    models: p.models || [],
    isDefault: index === 0,
  }))
}

const defaultSettings: Settings = {
  theme: 'dark',
  language: 'zh',
  autoStart: false,
  providers: [],
  defaultProviderId: null,
  defaultModel: null,
  temperature: 0.7,
  maxTokens: 2048,
  topP: 1.0,
  globalShortcut: 'Alt+Space',
  proxyEnabled: false,
  proxyType: 'http',
  proxyHost: '127.0.0.1',
  proxyPort: 7890,
  exportPath: '',
}

interface SettingsStore extends Settings {
  isLoading: boolean
  hasLoaded: boolean

  // Provider CRUD
  addProvider: (provider: Omit<ModelProvider, 'id'>) => void
  updateProvider: (id: string, updates: Partial<ModelProvider>) => void
  deleteProvider: (id: string) => void
  setDefaultProvider: (id: string) => void
  setDefaultModel: (model: string) => void

  // Settings updates
  setTheme: (theme: Settings['theme']) => void
  setLanguage: (language: Settings['language']) => void
  setAutoStart: (autoStart: boolean) => void
  setTemperature: (temperature: number) => void
  setMaxTokens: (maxTokens: number) => void
  setTopP: (topP: number) => void
  setGlobalShortcut: (shortcut: string) => void
  setProxyEnabled: (enabled: boolean) => void
  setProxyType: (type: Settings['proxyType']) => void
  setProxyHost: (host: string) => void
  setProxyPort: (port: number) => void
  setExportPath: (path: string) => void

  // Persistence
  loadSettings: () => Promise<void>
  saveSettings: () => Promise<void>

  // Get current config for chat
  getCurrentChatConfig: () => { baseUrl: string; apiKey: string; model: string; temperature: number; maxTokens: number; topP: number } | null
  getAllModels: () => Array<{ providerId: string; providerName: string; model: string }>
}

let saveTimeout: ReturnType<typeof setTimeout> | null = null

const broadcastSettingsChange = (state: SettingsStore) => {
  const doEmit = async () => {
    try {
      const { emit } = await import('@tauri-apps/api/event')
      await emit('settings-changed', {
        providers: state.providers,
        defaultProviderId: state.defaultProviderId,
        defaultModel: state.defaultModel,
      })
    } catch (error) {
      console.error('Failed to broadcast settings change:', error)
    }
  }
  doEmit()
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  ...defaultSettings,
  providers: createDefaultProviders(),
  isLoading: false,
  hasLoaded: false,

  // Provider CRUD
  addProvider: (provider) => {
    const newProvider: ModelProvider = {
      ...provider,
      id: generateId(),
    }
    set((state) => {
      const providers = [...state.providers, newProvider]
      // If this is the first provider, set it as default
      const defaultProviderId = state.defaultProviderId || newProvider.id
      const defaultModel = state.defaultModel || (newProvider.models[0] || null)
      return { providers, defaultProviderId, defaultModel }
    })
    get().saveSettings()
    broadcastSettingsChange(get())
  },

  updateProvider: (id, updates) => {
    set((state) => ({
      providers: state.providers.map((p) =>
        p.id === id ? { ...p, ...updates } : p
      ),
    }))
    get().saveSettings()
    broadcastSettingsChange(get())
  },

  deleteProvider: (id) => {
    set((state) => {
      const providers = state.providers.filter((p) => p.id !== id)
      let defaultProviderId = state.defaultProviderId
      let defaultModel = state.defaultModel

      // If deleting the default provider, select a new one
      if (state.defaultProviderId === id && providers.length > 0) {
        defaultProviderId = providers[0].id
        defaultModel = providers[0].models[0] || null
      } else if (providers.length === 0) {
        defaultProviderId = null
        defaultModel = null
      }

      return { providers, defaultProviderId, defaultModel }
    })
    get().saveSettings()
    broadcastSettingsChange(get())
  },

  setDefaultProvider: (id) => {
    set((state) => {
      const provider = state.providers.find((p) => p.id === id)
      return {
        defaultProviderId: id,
        defaultModel: provider?.models[0] || null,
        providers: state.providers.map((p) => ({
          ...p,
          isDefault: p.id === id,
        })),
      }
    })
    get().saveSettings()
    broadcastSettingsChange(get())
  },

  setDefaultModel: (model) => {
    set({ defaultModel: model })
    get().saveSettings()
    broadcastSettingsChange(get())
  },

  // Settings updates
  setTheme: (theme) => {
    set({ theme })
    get().saveSettings()

    // 广播主题变化事件到其他窗口
    const broadcastThemeChange = async () => {
      try {
        const { emit } = await import('@tauri-apps/api/event')
        await emit('theme-changed', { theme })
      } catch (error) {
        console.error('Failed to broadcast theme change:', error)
      }
    }
    broadcastThemeChange()
  },

  setLanguage: (language) => {
    set({ language })
    get().saveSettings()
  },

  setAutoStart: (autoStart) => {
    set({ autoStart })
    get().saveSettings()
  },

  setTemperature: (temperature) => {
    set({ temperature })
    get().saveSettings()
  },

  setMaxTokens: (maxTokens) => {
    set({ maxTokens })
    get().saveSettings()
  },

  setTopP: (topP) => {
    set({ topP })
    get().saveSettings()
  },

  setGlobalShortcut: (globalShortcut) => {
    set({ globalShortcut })
    get().saveSettings()
  },

  setProxyEnabled: (proxyEnabled) => {
    set({ proxyEnabled })
    get().saveSettings()
  },

  setProxyType: (proxyType) => {
    set({ proxyType })
    get().saveSettings()
  },

  setProxyHost: (proxyHost) => {
    set({ proxyHost })
    get().saveSettings()
  },

  setProxyPort: (proxyPort) => {
    set({ proxyPort })
    get().saveSettings()
  },

  setExportPath: (exportPath) => {
    set({ exportPath })
    get().saveSettings()
  },

  // Persistence
  loadSettings: async () => {
    if (get().isLoading) return
    set({ isLoading: true })

    try {
      const appDataDirPath = await appDataDir()
      const configPath = `${appDataDirPath}config.json`

      const fileExists = await exists(configPath)
      if (fileExists) {
        const content = await readTextFile(configPath)
        const savedSettings = JSON.parse(content)

        // Merge with defaults to ensure all fields exist
        set({
          ...defaultSettings,
          ...savedSettings,
          providers: savedSettings.providers?.length > 0
            ? savedSettings.providers
            : createDefaultProviders(),
          hasLoaded: true,
          isLoading: false,
        })
      } else {
        // First run, save default settings
        set({
          ...defaultSettings,
          providers: createDefaultProviders(),
          hasLoaded: true,
          isLoading: false,
        })
        await get().saveSettings()
      }
    } catch (error) {
      console.error('加载设置失败:', error)
      set({
        ...defaultSettings,
        providers: createDefaultProviders(),
        hasLoaded: true,
        isLoading: false,
      })
    }
  },

  saveSettings: async () => {
    // Debounce save
    if (saveTimeout) {
      clearTimeout(saveTimeout)
    }

    saveTimeout = setTimeout(async () => {
      try {
        const appDataDirPath = await appDataDir()
        const configPath = `${appDataDirPath}config.json`

        // Ensure directory exists
        const dirExists = await exists(appDataDirPath)
        if (!dirExists) {
          await mkdir(appDataDirPath, { recursive: true })
        }

        const settingsToSave: Settings = {
          theme: get().theme,
          language: get().language,
          autoStart: get().autoStart,
          providers: get().providers,
          defaultProviderId: get().defaultProviderId,
          defaultModel: get().defaultModel,
          temperature: get().temperature,
          maxTokens: get().maxTokens,
          topP: get().topP,
          globalShortcut: get().globalShortcut,
          proxyEnabled: get().proxyEnabled,
          proxyType: get().proxyType,
          proxyHost: get().proxyHost,
          proxyPort: get().proxyPort,
          exportPath: get().exportPath,
        }

        await writeTextFile(configPath, JSON.stringify(settingsToSave, null, 2))
      } catch (error) {
        console.error('保存设置失败:', error)
      }
    }, 500)
  },

  // Get current config for chat
  getCurrentChatConfig: () => {
    const state = get()
    const provider = state.providers.find((p) => p.id === state.defaultProviderId)
    if (!provider || !state.defaultModel) return null

    // 构建代理配置（如果启用）
    const proxy = state.proxyEnabled
      ? {
          proxyType: state.proxyType,
          host: state.proxyHost,
          port: state.proxyPort,
        }
      : undefined

    return {
      baseUrl: provider.baseUrl,
      apiKey: provider.apiKey,
      model: state.defaultModel,
      temperature: state.temperature,
      maxTokens: state.maxTokens,
      topP: state.topP,
      proxy,
    }
  },

  // Get all available models from all providers
  getAllModels: () => {
    const state = get()
    const models: Array<{ providerId: string; providerName: string; model: string }> = []

    state.providers.forEach((provider) => {
      provider.models.forEach((model) => {
        models.push({
          providerId: provider.id,
          providerName: provider.name,
          model,
        })
      })
    })

    return models
  },
}))
