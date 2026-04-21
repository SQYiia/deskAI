import React, { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useChatStore, type Conversation } from '../stores/chatStore'

// 格式化时间显示
const formatTime = (timestamp: number, t: (key: string) => string): string => {
  const date = new Date(timestamp)
  const now = new Date()
  const isToday = date.toDateString() === now.toDateString()
  
  if (isToday) {
    return date.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }
  
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) {
    return t('conversation.yesterday')
  }
  
  return date.toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric',
  })
}

// 单个会话列表项组件
interface ConversationItemProps {
  conversation: Conversation
  isActive: boolean
  onClick: () => void
  onDelete: (e: React.MouseEvent) => void
  onRename: (id: string, title: string) => void
}

const ConversationItem: React.FC<ConversationItemProps> = ({
  conversation,
  isActive,
  onClick,
  onDelete,
  onRename,
}) => {
  const { t } = useTranslation()
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(conversation.title)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [isEditing])

  const handleDoubleClick = () => {
    setIsEditing(true)
    setEditTitle(conversation.title)
  }

  const handleSave = () => {
    const trimmed = editTitle.trim()
    if (trimmed && trimmed !== conversation.title) {
      onRename(conversation.id, trimmed)
    }
    setIsEditing(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave()
    } else if (e.key === 'Escape') {
      setIsEditing(false)
      setEditTitle(conversation.title)
    }
  }

  return (
    <div
      onClick={onClick}
      className={`group relative px-3 py-3.5 rounded-[var(--radius-md)] cursor-pointer transition-all duration-200 mb-1.5 ${
        isActive
          ? 'bg-[var(--accent-color)]/10 border border-[var(--accent-color)]/20'
          : 'hover:bg-[var(--bg-tertiary)] border border-transparent'
      }`}
    >
      <div className="flex items-center gap-3">
        {/* 对话图标 */}
        <div className={`flex-shrink-0 w-9 h-9 rounded-[var(--radius-md)] flex items-center justify-center transition-all duration-200 ${
          isActive ? 'bg-[var(--accent-color)]/20 text-[var(--accent-color)]' : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
        }`}>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
        </div>

        {/* 标题和时间 */}
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <input
              ref={inputRef}
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleSave}
              onClick={(e) => e.stopPropagation()}
              className="w-full px-2 py-1 bg-[var(--bg-primary)] border border-[var(--accent-color)]/50 rounded-[var(--radius-sm)] text-[var(--text-primary)] text-sm outline-none focus:ring-2 focus:ring-[var(--accent-color)]/20"
            />
          ) : (
            <>
              <div
                onDoubleClick={handleDoubleClick}
                className={`text-sm font-medium truncate transition-colors ${
                  isActive ? 'text-[var(--text-primary)]' : 'text-[var(--text-primary)]'
                }`}
                title={t('conversation.rename')}
              >
                {conversation.title}
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">
                {formatTime(conversation.updatedAt, t)}
              </div>
            </>
          )}
        </div>

        {/* 删除按钮 */}
        {!isEditing && (
          <button
            onClick={onDelete}
            className={`flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-[var(--radius-sm)] opacity-0 group-hover:opacity-100 transition-all duration-200 ${
              isActive
                ? 'text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10'
                : 'text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10'
            }`}
            title={t('conversation.delete')}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}

// 会话列表组件
const ConversationList: React.FC = () => {
  const { t } = useTranslation()
  const {
    conversations,
    currentConversationId,
    createConversation,
    switchConversation,
    deleteConversation,
    renameConversation,
  } = useChatStore()

  const handleCreateConversation = () => {
    createConversation()
  }

  const handleDeleteConversation = (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    if (conversations.length === 1) {
      // 最后一个会话，删除后创建新的
      deleteConversation(id)
      createConversation()
    } else {
      deleteConversation(id)
    }
  }

  return (
    <div className="w-full h-full flex flex-col bg-[var(--bg-secondary)]">
      {/* 顶部标题和新建按钮 */}
      <div className="flex-shrink-0 p-4 border-b border-[var(--border-color)]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[var(--text-primary)] font-semibold text-sm tracking-wide">{t('conversation.title')}</h2>
        </div>
        <button
          onClick={handleCreateConversation}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-[#667eea] to-[#764ba2] hover:from-[#7c8ef0] hover:to-[#8b5fc4] text-white rounded-[var(--radius-md)] transition-all duration-300 text-sm font-medium shadow-lg shadow-purple-500/20 hover:shadow-xl hover:shadow-purple-500/30"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          {t('conversation.new')}
        </button>
      </div>

      {/* 会话列表 */}
      <div className="flex-1 overflow-y-auto p-3">
        {conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-[var(--text-muted)]">
            <svg className="w-10 h-10 mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <p className="text-xs">{t('conversation.empty')}</p>
          </div>
        ) : (
          conversations.map((conversation) => (
            <ConversationItem
              key={conversation.id}
              conversation={conversation}
              isActive={conversation.id === currentConversationId}
              onClick={() => switchConversation(conversation.id)}
              onDelete={(e) => handleDeleteConversation(e, conversation.id)}
              onRename={renameConversation}
            />
          ))
        )}
      </div>

      {/* 底部信息 */}
      <div className="flex-shrink-0 p-3 border-t border-[var(--border-color)]">
        <div className="text-xs text-[var(--text-muted)] text-center">
          {conversations.length} {t('conversation.count')}
        </div>
      </div>
    </div>
  )
}

export default ConversationList
