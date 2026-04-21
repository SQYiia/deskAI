import React from 'react'
import MarkdownRenderer from './MarkdownRenderer'
import type { Message } from '../stores/chatStore'

interface MessageBubbleProps {
  message: Message
}

// 格式化时间
const formatTime = (timestamp: number) => {
  const date = new Date(timestamp)
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

// 加载中动画组件
const LoadingIndicator: React.FC = () => (
  <div className="flex items-center gap-1.5 h-6">
    <span className="loading-dot w-2 h-2 bg-[var(--accent-color)] rounded-full" />
    <span className="loading-dot w-2 h-2 bg-[var(--accent-color)] rounded-full" />
    <span className="loading-dot w-2 h-2 bg-[var(--accent-color)] rounded-full" />
  </div>
)

const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isUser = message.role === 'user'
  const isAssistant = message.role === 'assistant'

  return (
    <div
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-5 animate-fade-in-up`}
    >
      <div className={`max-w-[85%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-1.5`}>
        {/* 消息气泡 */}
        <div
          className={`px-5 py-3.5 shadow-lg ${
            isUser
              ? 'bg-gradient-to-br from-[#1f6feb] to-[#388bfd] text-white rounded-[var(--radius-xl)] rounded-br-[var(--radius-sm)] shadow-blue-500/20'
              : 'bg-[var(--bg-ai-message)] text-[var(--text-primary)] rounded-[var(--radius-xl)] rounded-bl-[var(--radius-sm)] border-l-4 border-[var(--accent-color)] shadow-black/10'
          }`}
          style={{
            boxShadow: isUser 
              ? '0 4px 20px rgba(31, 111, 235, 0.25)' 
              : '0 4px 20px rgba(0, 0, 0, 0.15)'
          }}
        >
          {isAssistant ? (
            <MarkdownRenderer content={message.content} />
          ) : (
            <div className="whitespace-pre-wrap leading-relaxed">{message.content}</div>
          )}
          
          {/* 加载中状态 */}
          {message.isStreaming && (
            <div className="mt-3">
              <LoadingIndicator />
            </div>
          )}
        </div>

        {/* 时间戳 */}
        <span className="text-[11px] text-[var(--text-muted)] px-1 tracking-wide">
          {formatTime(message.timestamp)}
        </span>
      </div>
    </div>
  )
}

export default MessageBubble
