import { create } from 'zustand'
import type { ChatConfig, ChatMessage } from '../services/aiService'
import { useSettingsStore } from './settingsStore'
import { useRoleStore } from './roleStore'

export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: number
  isStreaming?: boolean
  error?: string
  promptTokens?: number
  completionTokens?: number
  totalTokens?: number
}

export interface Conversation {
  id: string
  title: string
  messages: Message[]
  createdAt: number
  updatedAt: number
  model?: string
}

// 默认 API 配置（当 settingsStore 不可用时使用）
export const defaultChatConfig: ChatConfig = {
  baseUrl: 'https://api.openai.com',
  apiKey: '',
  model: 'gpt-3.5-turbo',
  temperature: 0.7,
  maxTokens: 2048,
  topP: 1.0,
}

// 生成唯一 ID
const generateId = () => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

// 生成默认标题（从消息内容截取）
const generateTitleFromMessage = (content: string): string => {
  const trimmed = content.trim()
  if (trimmed.length <= 20) return trimmed
  return trimmed.substring(0, 20) + '...'
}

// 创建默认欢迎消息
const createWelcomeMessage = (): Message => ({
  id: generateId(),
  role: 'assistant',
  content: '你好！我是 DeskAI，有什么可以帮助你的吗？',
  timestamp: Date.now(),
})

interface ChatStore {
  // 多会话状态
  conversations: Conversation[]
  currentConversationId: string | null
  
  // 当前会话的消息（派生状态，直接访问当前会话的消息）
  messages: Message[]
  
  // 其他状态
  isGenerating: boolean
  currentStreamingId: string | null
  
  // 侧边栏状态
  isSidebarOpen: boolean
  
  // 多会话操作方法
  createConversation: () => string
  switchConversation: (id: string) => void
  deleteConversation: (id: string) => void
  renameConversation: (id: string, title: string) => void
  getCurrentConversation: () => Conversation | null
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  
  // 消息操作方法（操作当前会话的消息）
  addMessage: (role: 'user' | 'assistant' | 'system', content: string) => string
  updateMessage: (id: string, content: string) => void
  setMessageError: (id: string, error: string) => void
  updateMessageTokens: (id: string, promptTokens: number, completionTokens: number, totalTokens: number) => void
  setIsGenerating: (value: boolean) => void
  setCurrentStreamingId: (id: string | null) => void
  clearMessages: () => void
  getMessagesForApi: () => ChatMessage[]
  appendToStreamingMessage: (content: string) => void
  finalizeStreamingMessage: () => void
  
  // 获取当前配置（从 settingsStore 读取）
  getCurrentConfig: () => ChatConfig
  
  // 持久化相关
  loadConversations: (conversations: Conversation[]) => void
  getAllConversations: () => Conversation[]
}

export const useChatStore = create<ChatStore>((set, get) => ({
  // 初始状态
  conversations: [],
  currentConversationId: null,
  messages: [],
  isGenerating: false,
  currentStreamingId: null,
  isSidebarOpen: true,

  // 创建新会话
  createConversation: () => {
    const id = generateId()
    const newConversation: Conversation = {
      id,
      title: '新对话',
      messages: [createWelcomeMessage()],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    
    set((state) => ({
      conversations: [newConversation, ...state.conversations],
      currentConversationId: id,
      messages: newConversation.messages,
    }))
    
    return id
  },

  // 切换会话
  switchConversation: (id: string) => {
    const { conversations } = get()
    const conversation = conversations.find((c) => c.id === id)
    if (conversation) {
      set({
        currentConversationId: id,
        messages: conversation.messages,
        currentStreamingId: null,
        isGenerating: false,
      })
    }
  },

  // 删除会话
  deleteConversation: (id: string) => {
    const { conversations, currentConversationId } = get()
    const newConversations = conversations.filter((c) => c.id !== id)
    
    set(() => {
      // 如果删除的是当前会话，需要切换
      if (currentConversationId === id) {
        // 如果有其他会话，切换到第一个
        if (newConversations.length > 0) {
          return {
            conversations: newConversations,
            currentConversationId: newConversations[0].id,
            messages: newConversations[0].messages,
            currentStreamingId: null,
            isGenerating: false,
          }
        } else {
          // 没有会话了，清空当前会话
          return {
            conversations: [],
            currentConversationId: null,
            messages: [],
            currentStreamingId: null,
            isGenerating: false,
          }
        }
      }
      return { conversations: newConversations }
    })
  },

  // 重命名会话
  renameConversation: (id: string, title: string) => {
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === id ? { ...c, title, updatedAt: Date.now() } : c
      ),
    }))
  },

  // 获取当前会话
  getCurrentConversation: () => {
    const { conversations, currentConversationId } = get()
    if (!currentConversationId) return null
    return conversations.find((c) => c.id === currentConversationId) || null
  },

  // 切换侧边栏
  toggleSidebar: () => {
    set((state) => ({ isSidebarOpen: !state.isSidebarOpen }))
  },

  // 设置侧边栏状态
  setSidebarOpen: (open: boolean) => {
    set({ isSidebarOpen: open })
  },

  // 添加消息到当前会话
  addMessage: (role, content) => {
    const id = generateId()
    const newMessage: Message = {
      id,
      role,
      content,
      timestamp: Date.now(),
      isStreaming: role === 'assistant' && content === '',
    }
    
    const { currentConversationId, conversations } = get()
    
    // 如果没有当前会话，创建一个
    if (!currentConversationId) {
      const convId = generateId()
      const title = role === 'user' ? generateTitleFromMessage(content) : '新对话'
      const newConversation: Conversation = {
        id: convId,
        title,
        messages: [newMessage],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }
      set({
        conversations: [newConversation],
        currentConversationId: convId,
        messages: [newMessage],
      })
      return id
    }
    
    // 更新当前会话的消息
    const updatedConversations = conversations.map((c) => {
      if (c.id === currentConversationId) {
        // 如果是用户的第一条消息，自动更新标题
        let title = c.title
        if (role === 'user' && c.messages.length === 1 && c.messages[0].role === 'assistant') {
          title = generateTitleFromMessage(content)
        }
        return {
          ...c,
          title,
          messages: [...c.messages, newMessage],
          updatedAt: Date.now(),
        }
      }
      return c
    })
    
    set((state) => ({
      conversations: updatedConversations,
      messages: [...state.messages, newMessage],
    }))
    
    return id
  },

  // 更新消息内容
  updateMessage: (id, content) => {
    const { currentConversationId } = get()
    if (!currentConversationId) return
    
    set((state) => ({
      messages: state.messages.map((msg) =>
        msg.id === id ? { ...msg, content } : msg
      ),
      conversations: state.conversations.map((c) =>
        c.id === currentConversationId
          ? {
              ...c,
              messages: c.messages.map((msg) =>
                msg.id === id ? { ...msg, content } : msg
              ),
              updatedAt: Date.now(),
            }
          : c
      ),
    }))
  },

  // 设置消息错误
  setMessageError: (id, error) => {
    const { currentConversationId } = get()
    if (!currentConversationId) return
    
    set((state) => ({
      messages: state.messages.map((msg) =>
        msg.id === id ? { ...msg, error, isStreaming: false } : msg
      ),
      conversations: state.conversations.map((c) =>
        c.id === currentConversationId
          ? {
              ...c,
              messages: c.messages.map((msg) =>
                msg.id === id ? { ...msg, error, isStreaming: false } : msg
              ),
            }
          : c
      ),
    }))
  },

  // 更新消息 Token 统计
  updateMessageTokens: (id, promptTokens, completionTokens, totalTokens) => {
    const { currentConversationId } = get()
    if (!currentConversationId) return

    set((state) => ({
      messages: state.messages.map((msg) =>
        msg.id === id
          ? { ...msg, promptTokens, completionTokens, totalTokens }
          : msg
      ),
      conversations: state.conversations.map((c) =>
        c.id === currentConversationId
          ? {
              ...c,
              messages: c.messages.map((msg) =>
                msg.id === id
                  ? { ...msg, promptTokens, completionTokens, totalTokens }
                  : msg
              ),
            }
          : c
      ),
    }))
  },

  // 设置生成状态
  setIsGenerating: (value) => {
    set({ isGenerating: value })
  },

  // 设置当前流式消息ID
  setCurrentStreamingId: (id) => {
    set({ currentStreamingId: id })
  },

  // 获取当前配置（从 settingsStore 读取）
  getCurrentConfig: () => {
    try {
      const settingsState = useSettingsStore.getState()
      const config = settingsState.getCurrentChatConfig()
      if (config) {
        return config
      }
    } catch (error) {
      console.warn('无法从 settingsStore 获取配置，使用默认配置:', error)
    }
    return defaultChatConfig
  },

  // 清空当前会话消息
  clearMessages: () => {
    const { currentConversationId } = get()
    if (!currentConversationId) return
    
    const welcomeMsg = createWelcomeMessage()
    set((state) => ({
      messages: [welcomeMsg],
      conversations: state.conversations.map((c) =>
        c.id === currentConversationId
          ? {
              ...c,
              messages: [welcomeMsg],
              updatedAt: Date.now(),
            }
          : c
      ),
      isGenerating: false,
      currentStreamingId: null,
    }))
  },

  // 获取用于 API 的消息（包含 system prompt）
  getMessagesForApi: () => {
    const { messages } = get()
    
    // 获取当前角色
    let systemPrompt: string | null = null
    try {
      const currentRole = useRoleStore.getState().getCurrentRole()
      systemPrompt = currentRole?.systemPrompt || null
    } catch (error) {
      console.warn('无法从 roleStore 获取角色:', error)
    }
    
    // 构建 API 消息列表
    const apiMessages: ChatMessage[] = []
    
    // 如果有角色，添加 system 消息到最前面
    if (systemPrompt) {
      apiMessages.push({
        role: 'system',
        content: systemPrompt,
      })
    }
    
    // 添加用户和助手的消息
    messages.forEach((msg) => {
      if (msg.role === 'user' || msg.role === 'assistant') {
        apiMessages.push({
          role: msg.role,
          content: msg.content,
        })
      }
    })
    
    return apiMessages
  },

  // 追加到流式消息
  appendToStreamingMessage: (content) => {
    const { currentStreamingId, currentConversationId } = get()
    if (!currentStreamingId || !currentConversationId) return

    set((state) => {
      const updatedMessages = state.messages.map((msg) =>
        msg.id === currentStreamingId
          ? { ...msg, content: msg.content + content }
          : msg
      )
      
      return {
        messages: updatedMessages,
        conversations: state.conversations.map((c) =>
          c.id === currentConversationId
            ? {
                ...c,
                messages: c.messages.map((msg) =>
                  msg.id === currentStreamingId
                    ? { ...msg, content: msg.content + content }
                    : msg
                ),
              }
            : c
        ),
      }
    })
  },

  // 完成流式消息
  finalizeStreamingMessage: () => {
    const { currentStreamingId, currentConversationId } = get()
    if (!currentStreamingId || !currentConversationId) return

    set((state) => {
      const updatedMessages = state.messages.map((msg) =>
        msg.id === currentStreamingId ? { ...msg, isStreaming: false } : msg
      )
      
      return {
        messages: updatedMessages,
        currentStreamingId: null,
        isGenerating: false,
        conversations: state.conversations.map((c) =>
          c.id === currentConversationId
            ? {
                ...c,
                messages: c.messages.map((msg) =>
                  msg.id === currentStreamingId ? { ...msg, isStreaming: false } : msg
                ),
                updatedAt: Date.now(),
              }
            : c
        ),
      }
    })
  },

  // 加载会话（用于持久化恢复）
  loadConversations: (conversations: Conversation[]) => {
    if (conversations.length > 0) {
      // 按更新时间排序
      const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt)
      set({
        conversations: sorted,
        currentConversationId: sorted[0].id,
        messages: sorted[0].messages,
      })
    }
  },

  // 获取所有会话（用于持久化保存）
  getAllConversations: () => {
    return get().conversations
  },
}))
