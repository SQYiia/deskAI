import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { open } from '@tauri-apps/plugin-dialog'
import i18n from '../../i18n'
import { useSettingsStore } from '../../stores/settingsStore'
import { setAutostart, getAutostartStatus } from '../../services/systemService'

function GeneralSettings() {
  const { t } = useTranslation()
  const {
    theme,
    language,
    autoStart,
    exportPath,
    setTheme,
    setLanguage,
    setAutoStart,
    setExportPath,
  } = useSettingsStore()

  // 加载自启动状态
  useEffect(() => {
    const loadAutostartStatus = async () => {
      try {
        const status = await getAutostartStatus()
        setAutoStart(status)
      } catch (error) {
        console.error('获取自启动状态失败:', error)
      }
    }
    loadAutostartStatus()
  }, [setAutoStart])

  const handleAutoStartChange = async (enabled: boolean) => {
    try {
      await setAutostart(enabled)
      setAutoStart(enabled)
    } catch (error) {
      console.error('Failed to set autostart:', error)
    }
  }

  const handleLanguageChange = (lang: 'zh' | 'en') => {
    i18n.changeLanguage(lang)
    setLanguage(lang)
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="text-2xl font-semibold text-[var(--text-primary)] tracking-tight">{t('settings.general.title')}</h2>
        <p className="text-sm text-[var(--text-secondary)] mt-1">{t('settings.general.description')}</p>
      </div>

      {/* 主题设置 */}
      <div className="bg-[var(--bg-secondary)] rounded-[var(--radius-lg)] p-6 border border-[var(--border-color)]">
        <label className="block text-sm font-medium text-[var(--text-primary)] mb-4">{t('settings.general.theme')}</label>
        <div className="flex gap-3">
          {(['dark', 'light', 'system'] as const).map((themeOption) => (
            <button
              key={themeOption}
              onClick={() => setTheme(themeOption)}
              className={`flex items-center gap-2 px-4 py-3 rounded-[var(--radius-md)] border transition-all duration-200 ${
                theme === themeOption
                  ? 'border-[var(--accent-color)] bg-[var(--accent-color)]/10 text-[var(--accent-color)]'
                  : 'border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent-color)]/30 hover:text-[var(--text-primary)]'
              }`}
            >
              {themeOption === 'dark' && (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
              {themeOption === 'light' && (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              )}
              {themeOption === 'system' && (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              )}
              <span className="text-sm font-medium">
                {themeOption === 'dark' ? t('settings.general.themeDark') : themeOption === 'light' ? t('settings.general.themeLight') : t('settings.general.themeSystem')}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 语言设置 */}
      <div className="bg-[var(--bg-secondary)] rounded-[var(--radius-lg)] p-6 border border-[var(--border-color)]">
        <label className="block text-sm font-medium text-[var(--text-primary)] mb-4">{t('settings.general.language')}</label>
        <div className="flex gap-3">
          {(['zh', 'en'] as const).map((lang) => (
            <button
              key={lang}
              onClick={() => handleLanguageChange(lang)}
              className={`flex items-center gap-2 px-4 py-3 rounded-[var(--radius-md)] border transition-all duration-200 ${
                language === lang
                  ? 'border-[var(--accent-color)] bg-[var(--accent-color)]/10 text-[var(--accent-color)]'
                  : 'border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent-color)]/30 hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="text-sm font-medium">
                {lang === 'zh' ? t('settings.general.languageZh') : t('settings.general.languageEn')}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 开机自启 */}
      <div className="bg-[var(--bg-secondary)] rounded-[var(--radius-lg)] p-6 border border-[var(--border-color)]">
        <label className="block text-sm font-medium text-[var(--text-primary)] mb-4">{t('settings.general.systemStartup')}</label>
        <label className="flex items-center gap-3 cursor-pointer group">
          <div className="relative">
            <input
              type="checkbox"
              checked={autoStart}
              onChange={(e) => handleAutoStartChange(e.target.checked)}
              className="sr-only"
            />
            <div
              className={`w-12 h-7 rounded-full transition-colors duration-200 ${
                autoStart ? 'bg-[var(--accent-color)]' : 'bg-[var(--bg-tertiary)]'
              }`}
            >
              <div
                className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform duration-200 shadow-sm ${
                  autoStart ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </div>
          </div>
          <span className="text-sm text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
            {t('settings.general.autoStart')}
          </span>
        </label>
      </div>

      {/* 导出路径设置 */}
      <div className="bg-[var(--bg-secondary)] rounded-[var(--radius-lg)] p-6 border border-[var(--border-color)]">
        <label className="block text-sm font-medium text-[var(--text-primary)] mb-2">{t('settings.general.exportPath')}</label>
        <p className="text-xs text-[var(--text-secondary)] mb-4">{t('settings.general.exportPathDescription')}</p>
        <div className="flex items-center gap-3">
          <div className="flex-1 px-4 py-2.5 rounded-[var(--radius-md)] border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm text-[var(--text-secondary)] truncate">
            {exportPath || t('settings.general.exportPathDefault')}
          </div>
          <button
            onClick={async () => {
              try {
                const selected = await open({ directory: true })
                if (selected) {
                  setExportPath(selected as string)
                }
              } catch (error) {
                console.error('选择导出路径失败:', error)
              }
            }}
            className="px-4 py-2.5 rounded-[var(--radius-md)] border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm text-[var(--text-primary)] hover:border-[var(--accent-color)]/30 hover:text-[var(--accent-color)] transition-all duration-200 flex-shrink-0"
          >
            {t('settings.general.selectExportPath')}
          </button>
          {exportPath && (
            <button
              onClick={() => setExportPath('')}
              className="px-3 py-2.5 rounded-[var(--radius-md)] text-sm text-[var(--text-secondary)] hover:text-red-400 hover:bg-red-500/10 transition-all duration-200 flex-shrink-0"
              title={t('common.delete')}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default GeneralSettings
