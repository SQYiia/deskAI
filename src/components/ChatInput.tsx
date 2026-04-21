import React, { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'

interface ChatInputProps {
  onSend: (message: string) => void
  onStop?: () => void
  isGenerating: boolean
  disabled?: boolean
}

const ChatInput: React.FC<ChatInputProps> = ({
  onSend,
  onStop,
  isGenerating,
  disabled = false,
}) => {
  const { t } = useTranslation()
  const [input, setInput] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // 自动调整 textarea 高度
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`
    }
  }, [input])

  const handleSend = () => {
    if (!input.trim() || disabled) return
    onSend(input.trim())
    setInput('')
    // 重置高度
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (isGenerating) {
        onStop?.()
      } else {
        handleSend()
      }
    }
  }

  const handleStop = () => {
    onStop?.()
  }

  const isEmpty = !input.trim()

  return (
    <div className="flex items-end gap-3 p-4 bg-[var(--bg-secondary)]/80 backdrop-blur-md border-t border-[var(--border-color)]">
      {/* 输入框 */}
      <div className="flex-1 relative">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isGenerating ? t('chat.placeholderGenerating') : t('chat.placeholder')}
          disabled={disabled || isGenerating}
          rows={1}
          className="w-full px-5 py-3.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[var(--radius-lg)] 
                     text-[var(--text-primary)] placeholder-[var(--text-muted)] resize-none
                     focus:outline-none focus:border-[var(--accent-color)] focus:ring-2 focus:ring-[var(--accent-color)]/20
                     transition-all duration-300 min-h-[52px] max-h-[200px]"
          style={{ 
            overflow: 'auto',
            boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.1)'
          }}
        />
      </div>

      {/* 发送/停止按钮 */}
      {isGenerating ? (
        // 停止生成按钮
        <button
          onClick={handleStop}
          className="flex-shrink-0 w-12 h-12 flex items-center justify-center rounded-[var(--radius-md)]
                     bg-gradient-to-br from-red-500/20 to-red-600/20 text-red-400 hover:from-red-500/30 hover:to-red-600/30 hover:text-red-300
                     transition-all duration-200 border border-red-500/30 animate-pulse"
          title={t('chat.stop')}
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <rect x="6" y="6" width="12" height="12" rx="2" />
          </svg>
        </button>
      ) : (
        // 发送按钮
        <button
          onClick={handleSend}
          disabled={isEmpty || disabled}
          className={`flex-shrink-0 w-12 h-12 flex items-center justify-center rounded-[var(--radius-md)]
                     transition-all duration-300 ${
                       isEmpty || disabled
                         ? 'bg-[var(--bg-tertiary)] text-[var(--text-muted)] cursor-not-allowed'
                         : 'bg-gradient-to-br from-[var(--accent-color)] to-[#388bfd] text-white hover:scale-105 hover:shadow-lg hover:shadow-blue-500/25'
                     }`}
          title={t('chat.send')}
        >
          <svg
            className={`w-5 h-5 transition-transform duration-200 ${isEmpty || disabled ? '' : 'group-hover:translate-x-0.5'}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
            />
          </svg>
        </button>
      )}
    </div>
  )
}

export default ChatInput
