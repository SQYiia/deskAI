import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { useSettingsStore } from '../stores/settingsStore'
import SettingsTabs from '../components/settings/SettingsTabs'
import GeneralSettings from '../components/settings/GeneralSettings'
import ProviderSettings from '../components/settings/ProviderSettings'
import ModelParamSettings from '../components/settings/ModelParamSettings'
import ShortcutSettings from '../components/settings/ShortcutSettings'
import NetworkSettings from '../components/settings/NetworkSettings'

type TabType = 'general' | 'providers' | 'model-params' | 'shortcuts' | 'network'

function Settings() {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<TabType>('general')
  const { loadSettings, hasLoaded } = useSettingsStore()

  // 加载设置
  useEffect(() => {
    if (!hasLoaded) {
      loadSettings()
    }
  }, [loadSettings, hasLoaded])

  // 关闭窗口（隐藏而非退出）
  const handleClose = async () => {
    try {
      const window = getCurrentWindow()
      await window.hide()
    } catch (err) {
      console.error('隐藏窗口失败:', err)
    }
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'general':
        return <GeneralSettings />
      case 'providers':
        return <ProviderSettings />
      case 'model-params':
        return <ModelParamSettings />
      case 'shortcuts':
        return <ShortcutSettings />
      case 'network':
        return <NetworkSettings />
      default:
        return <GeneralSettings />
    }
  }

  return (
    <div className="w-full h-full flex flex-col bg-[var(--bg-primary)] overflow-hidden">
      {/* 标题栏 */}
      <div
        className="h-14 bg-[var(--bg-secondary)]/90 backdrop-blur-md border-b border-[var(--border-color)] flex items-center justify-between px-4 select-none flex-shrink-0"
        data-tauri-drag-region
      >
        <div className="flex items-center gap-3" data-tauri-drag-region>
          <div className="w-7 h-7 rounded-[var(--radius-md)] bg-gradient-to-br from-[#667eea] to-[#764ba2] flex items-center justify-center shadow-lg shadow-purple-500/20">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <h1 className="text-[var(--text-primary)] font-semibold text-sm tracking-wide" data-tauri-drag-region>
            {t('settings.title')}
          </h1>
        </div>

        {/* 关闭按钮 */}
        <button
          onClick={handleClose}
          className="w-9 h-9 flex items-center justify-center rounded-[var(--radius-md)] text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
          title={t('settings.close')}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* 主内容区域 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 左侧选项卡 */}
        <SettingsTabs activeTab={activeTab} onTabChange={setActiveTab} />

        {/* 右侧内容 */}
        <div className="flex-1 overflow-y-auto p-6 bg-[var(--bg-primary)]">
          {renderContent()}
        </div>
      </div>
    </div>
  )
}

export default Settings
