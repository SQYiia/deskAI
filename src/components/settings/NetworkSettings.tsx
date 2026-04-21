import { useTranslation } from 'react-i18next'
import { useSettingsStore } from '../../stores/settingsStore'

function NetworkSettings() {
  const { t } = useTranslation()
  const {
    proxyEnabled,
    proxyType,
    proxyHost,
    proxyPort,
    setProxyEnabled,
    setProxyType,
    setProxyHost,
    setProxyPort,
  } = useSettingsStore()

  return (
    <div className="space-y-8">
      <h2 className="text-xl font-semibold text-[#e0e0e0]">{t('settings.network.title')}</h2>
      <p className="text-sm text-[#888]">{t('settings.network.description')}</p>

      {/* 代理开关 */}
      <div className="bg-[#2a2a3e] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-[#e0e0e0]">{t('settings.network.enable')}</h3>
            <p className="text-xs text-[#888] mt-1">{t('settings.network.enableDesc')}</p>
          </div>
          <label className="relative cursor-pointer">
            <input
              type="checkbox"
              checked={proxyEnabled}
              onChange={(e) => setProxyEnabled(e.target.checked)}
              className="sr-only"
            />
            <div
              className={`w-11 h-6 rounded-full transition-colors ${
                proxyEnabled ? 'bg-[#3b82f6]' : 'bg-[#1a1a2e]'
              }`}
            >
              <div
                className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                  proxyEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </div>
          </label>
        </div>
      </div>

      {/* 代理设置 */}
      {proxyEnabled && (
        <div className="bg-[#2a2a3e] rounded-xl p-6 space-y-6">
          {/* 代理类型 */}
          <div className="space-y-3">
            <label className="block text-sm font-medium text-[#e0e0e0]">{t('settings.network.type')}</label>
            <div className="flex gap-3">
              {(['http', 'socks5'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setProxyType(type)}
                  className={`flex-1 px-4 py-2 rounded-lg border transition-all ${
                    proxyType === type
                      ? 'border-[#3b82f6] bg-[#3b82f6]/20 text-[#3b82f6]'
                      : 'border-[#3a3a4e] bg-[#1a1a2e] text-[#888] hover:border-[#3b82f6]/50'
                  }`}
                >
                  <span className="text-sm font-medium uppercase">{type}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 代理主机 */}
          <div className="space-y-3">
            <label className="block text-sm font-medium text-[#e0e0e0]">{t('settings.network.host')}</label>
            <input
              type="text"
              value={proxyHost}
              onChange={(e) => setProxyHost(e.target.value)}
              placeholder={t('settings.network.hostPlaceholder')}
              className="w-full px-4 py-2 bg-[#1a1a2e] border border-[#3a3a4e] rounded-lg text-[#e0e0e0] placeholder-[#666] focus:outline-none focus:border-[#3b82f6] transition-colors"
            />
          </div>

          {/* 代理端口 */}
          <div className="space-y-3">
            <label className="block text-sm font-medium text-[#e0e0e0]">{t('settings.network.port')}</label>
            <input
              type="number"
              value={proxyPort}
              onChange={(e) => {
                const value = parseInt(e.target.value)
                if (!isNaN(value) && value > 0 && value <= 65535) {
                  setProxyPort(value)
                }
              }}
              min="1"
              max="65535"
              placeholder={t('settings.network.portPlaceholder')}
              className="w-full px-4 py-2 bg-[#1a1a2e] border border-[#3a3a4e] rounded-lg text-[#e0e0e0] placeholder-[#666] focus:outline-none focus:border-[#3b82f6] transition-colors"
            />
          </div>

          {/* 代理地址预览 */}
          <div className="p-4 bg-[#1a1a2e] rounded-lg">
            <p className="text-xs text-[#888] mb-1">{t('settings.network.address')}</p>
            <code className="text-sm text-[#3b82f6] font-mono">
              {proxyType}://{proxyHost || '127.0.0.1'}:{proxyPort || '7890'}
            </code>
          </div>
        </div>
      )}

      {/* 说明 */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium text-[#e0e0e0]">{t('settings.network.instructions')}</h3>
        <ul className="space-y-2 text-sm text-[#888]">
          <li className="flex items-start gap-2">
            <svg className="w-4 h-4 mt-0.5 text-[#3b82f6]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{t('settings.network.instruction1')}</span>
          </li>
          <li className="flex items-start gap-2">
            <svg className="w-4 h-4 mt-0.5 text-[#3b82f6]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{t('settings.network.instruction2')}</span>
          </li>
          <li className="flex items-start gap-2">
            <svg className="w-4 h-4 mt-0.5 text-[#3b82f6]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{t('settings.network.instruction3')}</span>
          </li>
        </ul>
      </div>

      {/* 常见代理端口参考 */}
      {proxyEnabled && (
        <div className="p-4 bg-[#3b82f6]/10 border border-[#3b82f6]/30 rounded-lg">
          <h4 className="text-sm font-medium text-[#e0e0e0] mb-2">{t('settings.network.commonPorts')}</h4>
          <div className="grid grid-cols-2 gap-2 text-xs text-[#888]">
            <div className="flex justify-between">
              <span>{t('settings.network.clash')}</span>
              <span className="text-[#3b82f6]">7890</span>
            </div>
            <div className="flex justify-between">
              <span>{t('settings.network.clashVerge')}</span>
              <span className="text-[#3b82f6]">7890</span>
            </div>
            <div className="flex justify-between">
              <span>{t('settings.network.v2ray')}</span>
              <span className="text-[#3b82f6]">10808</span>
            </div>
            <div className="flex justify-between">
              <span>{t('settings.network.shadowsocks')}</span>
              <span className="text-[#3b82f6]">1080</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default NetworkSettings
