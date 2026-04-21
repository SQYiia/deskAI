import { useEffect, useRef, useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { WebviewWindow } from '@tauri-apps/api/webviewWindow'
import { listen, type UnlistenFn } from '@tauri-apps/api/event'
import { useChatStore } from '../stores/chatStore'
import { useSettingsStore } from '../stores/settingsStore'
import { usePersistence } from '../hooks/usePersistence'
import { sendChatMessage, stopGeneration } from '../services/aiService'
import { exportConversation, type ExportFormat } from '../services/exportService'
import MessageBubble from '../components/MessageBubble'
import ChatInput from '../components/ChatInput'
import ConversationList from '../components/ConversationList'
import RoleSelector from '../components/RoleSelector'
import RoleManager from '../components/RoleManager'

// 欢迎页面组件
const WelcomePage: React.FC<{ onCreateConversation: () => void }> = ({ onCreateConversation }) => {
  const { t } = useTranslation()
  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-[var(--bg-primary)] p-8">
      <div className="w-12 h-12 rounded-[var(--radius-xl)] bg-gradient-to-br from-[#667eea] via-[#764ba2] to-[#f093fb] flex items-center justify-center mb-5 shadow-2xl shadow-purple-500/20 animate-fade-in-up">
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
        </svg>
      </div>
      <h2 className="text-xl font-bold text-[var(--text-primary)] mb-2 tracking-tight">{t('chat.welcome.title')}</h2>
      <p className="text-[var(--text-secondary)] text-center mb-6 max-w-md text-sm leading-relaxed">
        {t('chat.welcome.description')}
      </p>
      <button
        onClick={onCreateConversation}
        className="flex items-center gap-2.5 px-5 py-2.5 bg-gradient-to-r from-[#667eea] to-[#764ba2] hover:from-[#7c8ef0] hover:to-[#8b5fc4] text-white rounded-[var(--radius-lg)] transition-all duration-300 font-medium shadow-lg shadow-purple-500/25 hover:shadow-xl hover:shadow-purple-500/30 hover:scale-105"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        {t('chat.newChat')}
      </button>
    </div>
  )
}

function ChatWindow() {
  const { t } = useTranslation()
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const unlistenRef = useRef<UnlistenFn[]>([])
  const titlebarRef = useRef<HTMLDivElement>(null)
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false)
  const [isRoleManagerOpen, setIsRoleManagerOpen] = useState(false)
  const [isExportDropdownOpen, setIsExportDropdownOpen] = useState(false)
  const [lastUsage, setLastUsage] = useState<{ promptTokens: number; completionTokens: number; totalTokens: number } | null>(null)
  
  // 使用持久化 hook
  const { saveImmediately } = usePersistence()
  
  // 使用 settings store
  const {
    providers,
    defaultProviderId,
    defaultModel,
    exportPath,
    setDefaultProvider,
    setDefaultModel,
  } = useSettingsStore()
  
  const { 
    messages, 
    isGenerating,
    currentStreamingId,
    currentConversationId,
    isSidebarOpen,
    addMessage, 
    setIsGenerating, 
    setCurrentStreamingId,
    setMessageError,
    updateMessageTokens,
    getMessagesForApi,
    appendToStreamingMessage,
    finalizeStreamingMessage,
    createConversation,
    toggleSidebar,
    getCurrentConfig,
    getCurrentConversation,
  } = useChatStore()

  // 自动滚动到底部
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  // 监听流式事件
  useEffect(() => {
    const setupListeners = async () => {
      // 监听文本块
      const unlistenChunk = await listen<{ content: string }>('chat-stream-chunk', (event) => {
        appendToStreamingMessage(event.payload.content)
      })

      // 监听流式完成
      const unlistenDone = await listen('chat-stream-done', () => {
        finalizeStreamingMessage()
      })

      // 监听错误
      const unlistenError = await listen<{ error: string }>('chat-stream-error', (event) => {
        const errorMsg = event.payload.error
        console.error('AI 流式错误:', errorMsg)
        if (currentStreamingId) {
          setMessageError(currentStreamingId, errorMsg)
        }
        setIsGenerating(false)
        setCurrentStreamingId(null)
      })

      // 监听 Token 用量统计
      const unlistenUsage = await listen<{ prompt_tokens: number; completion_tokens: number; total_tokens: number }>('chat-stream-usage', (event) => {
        const { prompt_tokens, completion_tokens, total_tokens } = event.payload
        setLastUsage({
          promptTokens: prompt_tokens,
          completionTokens: completion_tokens,
          totalTokens: total_tokens,
        })
        // 更新当前流式消息的 token 统计
        if (currentStreamingId) {
          updateMessageTokens(currentStreamingId, prompt_tokens, completion_tokens, total_tokens)
        }
      })

      unlistenRef.current = [unlistenChunk, unlistenDone, unlistenError, unlistenUsage]
    }

    setupListeners()

    return () => {
      // 清理监听器
      unlistenRef.current.forEach((unlisten) => unlisten())
      unlistenRef.current = []
    }
  }, [appendToStreamingMessage, finalizeStreamingMessage, setMessageError, setIsGenerating, setCurrentStreamingId, currentStreamingId])

  // 应用关闭前保存（使用 Tauri 窗口事件，比 beforeunload 更可靠）
  useEffect(() => {
    const currentWin = getCurrentWindow()
    const unlistenPromise = currentWin.onCloseRequested(async (event) => {
      event.preventDefault()
      await saveImmediately()
      await currentWin.hide()
    })
    
    return () => {
      unlistenPromise.then(fn => fn())
    }
  }, [saveImmediately])

  // 标题栏拖拽处理
  useEffect(() => {
    const titlebar = titlebarRef.current
    if (!titlebar) return

    const handleMouseDown = async (e: MouseEvent) => {
      // 如果点击在按钮或其他交互元素上，不处理拖拽
      const target = e.target as HTMLElement
      if (
        target.closest('button') ||
        target.closest('select') ||
        target.closest('input') ||
        target.closest('[role="button"]')
      ) {
        return
      }

      // 左键拖拽
      if (e.button === 0) {
        const window = getCurrentWindow()
        await window.startDragging()
      }
    }

    titlebar.addEventListener('mousedown', handleMouseDown)
    return () => titlebar.removeEventListener('mousedown', handleMouseDown)
  }, [])

  // 最小化窗口
  const handleMinimize = async () => {
    try {
      const window = getCurrentWindow()
      await window.minimize()
    } catch (err) {
      console.error('最小化窗口失败:', err)
    }
  }

  // 关闭窗口（隐藏而非退出）
  const handleClose = async () => {
    try {
      const window = getCurrentWindow()
      await window.hide()
    } catch (err) {
      console.error('隐藏窗口失败:', err)
    }
  }

  // 打开设置窗口
  const handleOpenSettings = async () => {
    try {
      const settingsWindow = await WebviewWindow.getByLabel('settings')
      if (settingsWindow) {
        await settingsWindow.show()
        await settingsWindow.setFocus()
      }
    } catch (err) {
      console.error('打开设置窗口失败:', err)
    }
  }

  // 处理模型选择
  const handleModelSelect = (providerId: string, model: string) => {
    setDefaultProvider(providerId)
    setDefaultModel(model)
    setIsModelDropdownOpen(false)
  }

  // 获取当前模型显示名称
  const getCurrentModelDisplay = () => {
    if (!defaultProviderId || !defaultModel) return t('chat.selectModel')
    const provider = providers.find(p => p.id === defaultProviderId)
    if (!provider) return t('chat.selectModel')
    return `${provider.name} / ${defaultModel}`
  }

  // 发送消息
  const handleSend = useCallback(async (content: string) => {
    // 添加用户消息
    addMessage('user', content)
    
    // 设置生成状态
    setIsGenerating(true)
    
    // 创建 AI 消息（空内容，流式中）
    const aiMessageId = addMessage('assistant', '')
    setCurrentStreamingId(aiMessageId)

    try {
      // 获取所有消息用于 API 调用
      const apiMessages = getMessagesForApi()
      
      // 从 settingsStore 获取当前配置
      const config = getCurrentConfig()
      
      // 调用 AI API
      await sendChatMessage(apiMessages, config)
    } catch (error) {
      console.error('发送消息失败:', error)
      const errorMsg = error instanceof Error ? error.message : '未知错误'
      setMessageError(aiMessageId, `请求失败: ${errorMsg}`)
      setIsGenerating(false)
      setCurrentStreamingId(null)
    }
  }, [addMessage, setIsGenerating, setCurrentStreamingId, getMessagesForApi, getCurrentConfig, setMessageError])

  // 停止生成
  const handleStop = useCallback(async () => {
    try {
      await stopGeneration()
    } catch (error) {
      console.error('停止生成失败:', error)
    }
    setIsGenerating(false)
    setCurrentStreamingId(null)
  }, [setIsGenerating, setCurrentStreamingId])

  // 处理导出
  const handleExport = async (format: ExportFormat) => {
    const conversation = getCurrentConversation()
    if (!conversation) return

    const result = await exportConversation(conversation, format, exportPath || undefined)
    if (result.success) {
      // 导出成功，可以显示提示
      console.log('导出成功')
    } else if (result.error) {
      console.error('导出失败:', result.error)
    }
    setIsExportDropdownOpen(false)
  }

  // 计算当前对话的总 Token 用量
  const totalTokensInConversation = messages.reduce((sum, msg) => sum + (msg.totalTokens || 0), 0)

  const hasActiveConversation = !!currentConversationId && messages.length > 0

  return (
    <div className="w-full h-full flex bg-[var(--bg-primary)] overflow-hidden">
      {/* 侧边栏 */}
      <div
        className={`flex-shrink-0 h-full transition-all duration-300 ease-in-out overflow-hidden ${
          isSidebarOpen ? 'w-[260px] opacity-100' : 'w-0 opacity-0'
        }`}
      >
        <ConversationList />
      </div>

      {/* 主内容区域 */}
      <div className="flex-1 flex flex-col h-full min-w-0">
        {/* 顶部标题栏 */}
        <div 
          ref={titlebarRef}
          className="h-14 bg-[var(--bg-secondary)]/90 backdrop-blur-md border-b border-[var(--border-color)] flex items-center justify-between px-3 select-none flex-shrink-0 relative z-20 min-w-0 cursor-default"
        >
          {/* 左侧：侧边栏切换按钮 + 标题 */}
          <div className="flex items-center gap-1 flex-shrink-0 min-w-0">
            {/* 侧边栏切换按钮 */}
            <button
              onClick={toggleSidebar}
              className="w-8 h-8 pointer-events-auto flex items-center justify-center rounded-[var(--radius-md)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] transition-all duration-200"
              title={isSidebarOpen ? t('chat.sidebar.collapse') : t('chat.sidebar.expand')}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {isSidebarOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>

            <div className="w-6 h-6 rounded-[var(--radius-md)] bg-gradient-to-br from-[#667eea] to-[#764ba2] flex items-center justify-center shadow-lg shadow-purple-500/20">
              <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <h1 className="text-[var(--text-primary)] font-semibold text-sm tracking-wide hidden lg:block">
              {t('chat.title')}
            </h1>
          </div>

          {/* 中间：角色选择器 + 模型选择器 */}
          <div className="flex items-center gap-1 min-w-0 flex-1 justify-center">
            {/* 角色选择器 */}
            <RoleSelector onOpenRoleManager={() => setIsRoleManagerOpen(true)} />
            
            {/* 模型选择器 */}
            <div className="relative">
              <button
                onClick={() => setIsModelDropdownOpen(!isModelDropdownOpen)}
                className="flex items-center gap-2 px-2 py-1.5 bg-[var(--bg-primary)] hover:bg-[var(--bg-tertiary)] border border-[var(--border-color)] rounded-[var(--radius-md)] text-sm text-[var(--text-primary)] transition-all duration-200 hover:border-[var(--accent-color)]/30"
              >
                <svg className="w-3.5 h-3.5 text-[var(--accent-color)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                </svg>
                <span className="max-w-[60px] truncate hidden sm:inline">{getCurrentModelDisplay()}</span>
                <svg className={`w-3 h-3 text-[var(--text-secondary)] transition-transform duration-200 ${isModelDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

            {/* 模型下拉菜单 */}
            {isModelDropdownOpen && (
              <div className="absolute top-full left-0 mt-2 w-64 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-[var(--radius-lg)] shadow-2xl shadow-black/30 z-[100] max-h-64 overflow-y-auto animate-scale-in">
                {providers.length === 0 ? (
                  <div className="p-4 text-sm text-[var(--text-secondary)] text-center">
                    {t('chat.noModel')}
                  </div>
                ) : (
                  providers.map((provider) => (
                    <div key={provider.id} className="border-b border-[var(--border-color)] last:border-b-0">
                      <div className="px-3 py-2 text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-primary)]">
                        {provider.name}
                      </div>
                      {provider.models.map((model) => (
                        <button
                          key={`${provider.id}-${model}`}
                          onClick={() => handleModelSelect(provider.id, model)}
                          className={`w-full px-3 py-2.5 text-left text-sm transition-all duration-150 flex items-center justify-between ${
                            provider.id === defaultProviderId && model === defaultModel
                              ? 'bg-[var(--accent-color)]/10 text-[var(--accent-color)]'
                              : 'text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]'
                          }`}
                        >
                          <span className="truncate">{model}</span>
                          {provider.id === defaultProviderId && model === defaultModel && (
                            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </button>
                      ))}
                    </div>
                  ))
                )}
              </div>
            )}
            </div>
          </div>

          {/* 右侧：窗口控制按钮 */}
          <div className="flex items-center gap-0.5 flex-shrink-0 pointer-events-auto">
            {/* 导出按钮 */}
            {hasActiveConversation && (
              <div className="relative">
                <button
                  onClick={() => setIsExportDropdownOpen(!isExportDropdownOpen)}
                  className="w-8 h-8 pointer-events-auto flex items-center justify-center rounded-[var(--radius-md)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] transition-all duration-200"
                  title={t('chat.export.title')}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                </button>
                          
                {/* 导出下拉菜单 */}
                {isExportDropdownOpen && (
                  <div className="absolute top-full right-0 mt-2 w-48 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-[var(--radius-lg)] shadow-2xl shadow-black/30 z-[100] animate-scale-in overflow-hidden">
                    <div className="py-1">
                      <button
                        onClick={() => handleExport('markdown')}
                        className="w-full px-4 py-2.5 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] transition-all duration-150 flex items-center gap-2"
                      >
                        <svg className="w-4 h-4 text-[var(--accent-color)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        {t('chat.export.markdown')}
                      </button>
                      <button
                        onClick={() => handleExport('txt')}
                        className="w-full px-4 py-2.5 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] transition-all duration-150 flex items-center gap-2"
                      >
                        <svg className="w-4 h-4 text-[var(--accent-color)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        {t('chat.export.txt')}
                      </button>
                      <button
                        onClick={() => handleExport('json')}
                        className="w-full px-4 py-2.5 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] transition-all duration-150 flex items-center gap-2"
                      >
                        <svg className="w-4 h-4 text-[var(--accent-color)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                        {t('chat.export.json')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          
            {/* 设置按钮 */}
            <button
              onClick={handleOpenSettings}
              className="w-8 h-8 pointer-events-auto flex items-center justify-center rounded-[var(--radius-md)] text-[var(--text-secondary)] hover:text-[var(--accent-color)] hover:bg-[var(--bg-tertiary)] transition-all duration-200"
              title={t('settings.tabs.general')}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572-1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>

            {/* 最小化按钮 */}
            <button
              onClick={handleMinimize}
              className="w-8 h-8 pointer-events-auto flex items-center justify-center rounded-[var(--radius-md)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] transition-all duration-200"
              title={t('common.minimize')}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
              </svg>
            </button>
            
            {/* 关闭按钮 */}
            <button
              onClick={handleClose}
              className="w-8 h-8 pointer-events-auto flex items-center justify-center rounded-[var(--radius-md)] text-[var(--text-secondary)] hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
              title="隐藏窗口"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* 消息区域或欢迎页面 */}
        {hasActiveConversation ? (
          <>
            {/* 消息列表区域 */}
            <div 
              ref={messagesContainerRef}
              className="flex-1 overflow-y-auto p-4 bg-[var(--bg-primary)]"
            >
              <div className="max-w-4xl mx-auto">
                {messages.map((message) => (
                  <MessageBubble key={message.id} message={message} />
                ))}
                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Token 统计状态栏 */}
            {(totalTokensInConversation > 0 || lastUsage) && (
              <div className="flex-shrink-0 px-4 py-2 bg-[var(--bg-secondary)]/80 backdrop-blur-sm border-t border-[var(--border-color)] text-[11px] text-[var(--text-muted)] flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {totalTokensInConversation > 0 && (
                    <span className="flex items-center gap-1.5">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      {t('chat.tokens.totalConversation')}: {totalTokensInConversation.toLocaleString()}
                    </span>
                  )}
                </div>
                {lastUsage && (
                  <div className="flex items-center gap-3">
                    <span>{t('chat.tokens.lastRequest')}: {lastUsage.totalTokens.toLocaleString()}</span>
                    <span className="text-[var(--text-secondary)] opacity-70">
                      ({t('chat.tokens.prompt')}: {lastUsage.promptTokens.toLocaleString()}, {t('chat.tokens.completion')}: {lastUsage.completionTokens.toLocaleString()})
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* 底部输入区域 */}
            <div className="flex-shrink-0 relative z-10">
              <ChatInput
                onSend={handleSend}
                onStop={handleStop}
                isGenerating={isGenerating}
              />
            </div>
          </>
        ) : (
          <WelcomePage onCreateConversation={createConversation} />
        )}
      </div>
      
      {/* 角色管理面板 */}
      <RoleManager 
        isOpen={isRoleManagerOpen} 
        onClose={() => setIsRoleManagerOpen(false)} 
      />
    </div>
  )
}

export default ChatWindow
