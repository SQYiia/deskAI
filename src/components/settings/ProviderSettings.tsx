import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSettingsStore, type ModelProvider } from '../../stores/settingsStore'

interface ProviderFormData {
  name: string
  baseUrl: string
  apiKey: string
  models: string
  isDefault: boolean
}

const defaultFormData: ProviderFormData = {
  name: '',
  baseUrl: '',
  apiKey: '',
  models: '',
  isDefault: false,
}

function ProviderSettings() {
  const { t } = useTranslation()
  const {
    providers,
    defaultProviderId,
    defaultModel,
    addProvider,
    updateProvider,
    deleteProvider,
    setDefaultProvider,
    setDefaultModel,
  } = useSettingsStore()

  const [isEditing, setIsEditing] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState<ProviderFormData>(defaultFormData)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)

  const handleAddClick = () => {
    setIsEditing(true)
    setEditingId(null)
    setFormData(defaultFormData)
  }

  const handleEditClick = (provider: ModelProvider) => {
    setIsEditing(true)
    setEditingId(provider.id)
    setFormData({
      name: provider.name,
      baseUrl: provider.baseUrl,
      apiKey: provider.apiKey,
      models: provider.models.join(', '),
      isDefault: provider.isDefault,
    })
  }

  const handleCancel = () => {
    setIsEditing(false)
    setEditingId(null)
    setFormData(defaultFormData)
  }

  const handleSave = () => {
    const models = formData.models
      .split(',')
      .map((m) => m.trim())
      .filter((m) => m.length > 0)

    const providerData = {
      name: formData.name,
      baseUrl: formData.baseUrl,
      apiKey: formData.apiKey,
      models,
      isDefault: formData.isDefault,
    }

    if (editingId) {
      updateProvider(editingId, providerData)
      if (formData.isDefault) {
        setDefaultProvider(editingId)
      }
    } else {
      addProvider(providerData)
    }

    setIsEditing(false)
    setEditingId(null)
    setFormData(defaultFormData)
  }

  const handleDelete = (id: string) => {
    deleteProvider(id)
    setShowDeleteConfirm(null)
  }

  const handleSetDefault = (id: string) => {
    setDefaultProvider(id)
  }

  const handleSetDefaultModel = (providerId: string, model: string) => {
    setDefaultProvider(providerId)
    setDefaultModel(model)
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-[var(--text-primary)] tracking-tight">{t('settings.providers.title')}</h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">{t('settings.providers.description')}</p>
        </div>
        {!isEditing && (
          <button
            onClick={handleAddClick}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#667eea] to-[#764ba2] hover:from-[#7c8ef0] hover:to-[#8b5fc4] text-white rounded-[var(--radius-md)] transition-all duration-300 text-sm font-medium shadow-lg shadow-purple-500/20 hover:shadow-xl"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {t('settings.providers.add')}
          </button>
        )}
      </div>

      {isEditing ? (
        // 编辑表单
        <div className="bg-[var(--bg-secondary)] rounded-[var(--radius-lg)] p-6 space-y-5 border border-[var(--border-color)]">
          <h3 className="text-lg font-medium text-[var(--text-primary)]">
            {editingId ? t('settings.providers.edit') : t('settings.providers.addNew')}
          </h3>

          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">{t('settings.providers.name')}</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder={t('settings.providers.namePlaceholder')}
                className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[var(--radius-md)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-color)] focus:ring-2 focus:ring-[var(--accent-color)]/20 transition-all duration-200"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">{t('settings.providers.baseUrl')}</label>
              <input
                type="text"
                value={formData.baseUrl}
                onChange={(e) => setFormData({ ...formData, baseUrl: e.target.value })}
                placeholder={t('settings.providers.baseUrlPlaceholder')}
                className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[var(--radius-md)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-color)] focus:ring-2 focus:ring-[var(--accent-color)]/20 transition-all duration-200"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">{t('settings.providers.apiKey')}</label>
              <input
                type="password"
                value={formData.apiKey}
                onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                placeholder={t('settings.providers.apiKeyPlaceholder')}
                className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[var(--radius-md)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-color)] focus:ring-2 focus:ring-[var(--accent-color)]/20 transition-all duration-200"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
                {t('settings.providers.models')}
              </label>
              <input
                type="text"
                value={formData.models}
                onChange={(e) => setFormData({ ...formData, models: e.target.value })}
                placeholder={t('settings.providers.modelsPlaceholder')}
                className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[var(--radius-md)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-color)] focus:ring-2 focus:ring-[var(--accent-color)]/20 transition-all duration-200"
              />
            </div>

            <label className="flex items-center gap-3 cursor-pointer">
              <div className="relative">
                <input
                  type="checkbox"
                  checked={formData.isDefault}
                  onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
                  className="sr-only"
                />
                <div className={`w-10 h-6 rounded-full transition-colors duration-200 ${formData.isDefault ? 'bg-[var(--accent-color)]' : 'bg-[var(--bg-tertiary)]'}`}>
                  <div className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform duration-200 ${formData.isDefault ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
              </div>
              <span className="text-sm text-[var(--text-secondary)]">{t('settings.providers.setDefault')}</span>
            </label>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={handleSave}
              disabled={!formData.name || !formData.baseUrl}
              className="flex-1 px-4 py-2.5 bg-gradient-to-r from-[#667eea] to-[#764ba2] hover:from-[#7c8ef0] hover:to-[#8b5fc4] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-[var(--radius-md)] transition-all duration-300 text-sm font-medium shadow-lg shadow-purple-500/20"
            >
              {t('settings.providers.save')}
            </button>
            <button
              onClick={handleCancel}
              className="flex-1 px-4 py-2.5 bg-[var(--bg-tertiary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-[var(--radius-md)] transition-all duration-200 text-sm font-medium"
            >
              {t('settings.providers.cancel')}
            </button>
          </div>
        </div>
      ) : (
        // 供应商列表
        <div className="space-y-4">
          {providers.length === 0 ? (
            <div className="text-center py-12 text-[var(--text-muted)]">
              <svg className="w-12 h-12 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
              </svg>
              <p>{t('settings.providers.noProviders')}</p>
            </div>
          ) : (
            providers.map((provider) => (
              <div
                key={provider.id}
                className={`bg-[var(--bg-secondary)] rounded-[var(--radius-lg)] p-5 border transition-all duration-200 ${
                  provider.id === defaultProviderId
                    ? 'border-[var(--accent-color)]/30 bg-[var(--accent-color)]/5'
                    : 'border-[var(--border-color)] hover:border-[var(--border-color)]/80'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-lg font-medium text-[var(--text-primary)]">{provider.name}</h3>
                      {provider.id === defaultProviderId && (
                        <span className="px-2 py-0.5 bg-[var(--accent-color)]/20 text-[var(--accent-color)] text-xs rounded-full font-medium">
                          {t('settings.providers.default')}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[var(--text-muted)] mb-3">{provider.baseUrl}</p>

                    {/* 模型列表 */}
                    <div className="flex flex-wrap gap-2 mb-4">
                      {provider.models.map((model) => (
                        <button
                          key={model}
                          onClick={() => handleSetDefaultModel(provider.id, model)}
                          className={`px-3 py-1.5 text-xs rounded-full transition-all duration-200 ${
                            provider.id === defaultProviderId && model === defaultModel
                              ? 'bg-[var(--accent-color)] text-white shadow-lg shadow-blue-500/20'
                              : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-color)]'
                          }`}
                        >
                          {model}
                          {provider.id === defaultProviderId && model === defaultModel && (
                            <span className="ml-1">✓</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 操作按钮 */}
                  <div className="flex items-center gap-1">
                    {provider.id !== defaultProviderId && (
                      <button
                        onClick={() => handleSetDefault(provider.id)}
                        className="p-2 text-[var(--text-muted)] hover:text-[var(--accent-color)] hover:bg-[var(--accent-color)]/10 rounded-[var(--radius-md)] transition-all duration-200"
                        title={t('settings.providers.setDefault')}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                        </svg>
                      </button>
                    )}
                    <button
                      onClick={() => handleEditClick(provider)}
                      className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] rounded-[var(--radius-md)] transition-all duration-200"
                      title={t('settings.providers.editBtn')}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setShowDeleteConfirm(provider.id)}
                      className="p-2 text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 rounded-[var(--radius-md)] transition-all duration-200"
                      title={t('settings.providers.deleteBtn')}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* 删除确认 */}
                {showDeleteConfirm === provider.id && (
                  <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-[var(--radius-md)]">
                    <p className="text-sm text-red-400 mb-3">{t('settings.providers.deleteConfirm')}</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDelete(provider.id)}
                        className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm rounded-[var(--radius-md)] transition-colors"
                      >
                        {t('settings.providers.delete')}
                      </button>
                      <button
                        onClick={() => setShowDeleteConfirm(null)}
                        className="px-4 py-2 bg-[var(--bg-tertiary)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] text-sm rounded-[var(--radius-md)] transition-colors"
                      >
                        {t('settings.providers.cancel')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}

export default ProviderSettings
