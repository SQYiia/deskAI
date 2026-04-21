import { useTranslation } from 'react-i18next'
import { useSettingsStore } from '../../stores/settingsStore'

function ModelParamSettings() {
  const { t } = useTranslation()
  const {
    temperature,
    maxTokens,
    topP,
    setTemperature,
    setMaxTokens,
    setTopP,
  } = useSettingsStore()

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="text-2xl font-semibold text-[var(--text-primary)] tracking-tight">{t('settings.modelParams.title')}</h2>
        <p className="text-sm text-[var(--text-secondary)] mt-1">{t('settings.modelParams.description')}</p>
      </div>

      {/* Temperature */}
      <div className="bg-[var(--bg-secondary)] rounded-[var(--radius-lg)] p-6 border border-[var(--border-color)] space-y-5">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-[var(--text-primary)]">{t('settings.modelParams.temperature')}</label>
          <span className="text-sm text-[var(--accent-color)] font-mono bg-[var(--bg-primary)] px-3 py-1 rounded-[var(--radius-sm)]">{temperature.toFixed(1)}</span>
        </div>
        <input
          type="range"
          min="0"
          max="2"
          step="0.1"
          value={temperature}
          onChange={(e) => setTemperature(parseFloat(e.target.value))}
          className="w-full h-2 bg-[var(--bg-tertiary)] rounded-lg appearance-none cursor-pointer accent-[var(--accent-color)]"
        />
        <div className="flex justify-between text-xs text-[var(--text-muted)]">
          <span>{t('settings.modelParams.precise')}</span>
          <span>{t('settings.modelParams.balanced')}</span>
          <span>{t('settings.modelParams.creative')}</span>
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          {t('settings.modelParams.temperatureDescription')}
        </p>
      </div>

      {/* Max Tokens */}
      <div className="bg-[var(--bg-secondary)] rounded-[var(--radius-lg)] p-6 border border-[var(--border-color)] space-y-5">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-[var(--text-primary)]">{t('settings.modelParams.maxTokens')}</label>
          <input
            type="number"
            value={maxTokens}
            onChange={(e) => {
              const value = parseInt(e.target.value)
              if (!isNaN(value) && value > 0) {
                setMaxTokens(value)
              }
            }}
            min="1"
            max="8192"
            className="w-24 px-3 py-1.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[var(--radius-md)] text-sm text-[var(--text-primary)] text-center focus:outline-none focus:border-[var(--accent-color)] focus:ring-2 focus:ring-[var(--accent-color)]/20 transition-all"
          />
        </div>
        <input
          type="range"
          min="256"
          max="8192"
          step="256"
          value={maxTokens}
          onChange={(e) => setMaxTokens(parseInt(e.target.value))}
          className="w-full h-2 bg-[var(--bg-tertiary)] rounded-lg appearance-none cursor-pointer accent-[var(--accent-color)]"
        />
        <div className="flex justify-between text-xs text-[var(--text-muted)]">
          <span>256</span>
          <span>4096</span>
          <span>8192</span>
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          {t('settings.modelParams.maxTokensDescription')}
        </p>
      </div>

      {/* Top P */}
      <div className="bg-[var(--bg-secondary)] rounded-[var(--radius-lg)] p-6 border border-[var(--border-color)] space-y-5">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-[var(--text-primary)]">{t('settings.modelParams.topP')}</label>
          <span className="text-sm text-[var(--accent-color)] font-mono bg-[var(--bg-primary)] px-3 py-1 rounded-[var(--radius-sm)]">{topP.toFixed(1)}</span>
        </div>
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={topP}
          onChange={(e) => setTopP(parseFloat(e.target.value))}
          className="w-full h-2 bg-[var(--bg-tertiary)] rounded-lg appearance-none cursor-pointer accent-[var(--accent-color)]"
        />
        <div className="flex justify-between text-xs text-[var(--text-muted)]">
          <span>0</span>
          <span>0.5</span>
          <span>1.0</span>
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          {t('settings.modelParams.topPDescription')}
        </p>
      </div>

      {/* 重置按钮 */}
      <div className="pt-4">
        <button
          onClick={() => {
            setTemperature(0.7)
            setMaxTokens(2048)
            setTopP(1.0)
          }}
          className="px-5 py-2.5 bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-[var(--radius-md)] transition-all duration-200 text-sm font-medium"
        >
          {t('settings.modelParams.reset')}
        </button>
      </div>
    </div>
  )
}

export default ModelParamSettings
