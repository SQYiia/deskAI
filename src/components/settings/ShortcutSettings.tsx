import { useTranslation } from 'react-i18next'
import { useSettingsStore } from '../../stores/settingsStore'

function ShortcutSettings() {
  const { t } = useTranslation()
  const { globalShortcut } = useSettingsStore()

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="text-2xl font-semibold text-[var(--text-primary)] tracking-tight">{t('settings.shortcuts.title')}</h2>
        <p className="text-sm text-[var(--text-secondary)] mt-1">{t('settings.shortcuts.description')}</p>
      </div>

      {/* 全局快捷键 */}
      <div className="bg-[var(--bg-secondary)] rounded-[var(--radius-lg)] p-6 border border-[var(--border-color)] space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-[var(--text-primary)]">{t('settings.shortcuts.globalShortcut')}</h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">{t('settings.shortcuts.globalShortcutDesc')}</p>
          </div>
          <div className="flex items-center gap-2">
            <kbd className="px-4 py-2 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[var(--radius-md)] text-sm text-[var(--accent-color)] font-mono shadow-sm">
              {globalShortcut}
            </kbd>
          </div>
        </div>
      </div>

      {/* 说明 */}
      <div className="bg-[var(--bg-secondary)] rounded-[var(--radius-lg)] p-6 border border-[var(--border-color)] space-y-4">
        <h3 className="text-sm font-medium text-[var(--text-primary)]">{t('settings.shortcuts.instructions')}</h3>
        <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
          <li className="flex items-start gap-3">
            <svg className="w-4 h-4 mt-0.5 text-[var(--accent-color)] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>全局快捷键在系统任何地方都有效，即使 DeskAI 处于隐藏状态</span>
          </li>
          <li className="flex items-start gap-3">
            <svg className="w-4 h-4 mt-0.5 text-[var(--accent-color)] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{t('settings.shortcuts.instruction2')}</span>
          </li>
          <li className="flex items-start gap-3">
            <svg className="w-4 h-4 mt-0.5 text-[var(--accent-color)] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{t('settings.shortcuts.instruction3')}</span>
          </li>
        </ul>
      </div>

      {/* 提示 */}
      <div className="p-5 bg-[var(--accent-color)]/10 border border-[var(--accent-color)]/20 rounded-[var(--radius-lg)]">
        <div className="flex items-start gap-3">
          <svg className="w-5 h-5 text-[var(--accent-color)] mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          <div>
            <h4 className="text-sm font-medium text-[var(--text-primary)]">{t('settings.shortcuts.tip')}</h4>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              {t('settings.shortcuts.tipContent')}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ShortcutSettings
