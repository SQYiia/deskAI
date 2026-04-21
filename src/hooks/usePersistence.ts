import { useEffect, useRef, useCallback } from 'react'
import { useChatStore } from '../stores/chatStore'
import { useRoleStore } from '../stores/roleStore'
import { useSettingsStore } from '../stores/settingsStore'
import { loadAllConversations, saveAllConversations, deleteConversationFile } from '../services/persistenceService'

const SAVE_DEBOUNCE_MS = 500

export function usePersistence() {
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isInitializedRef = useRef(false)
  
  const conversations = useChatStore((state) => state.conversations)
  const loadConversations = useChatStore((state) => state.loadConversations)
  const getAllConversations = useChatStore((state) => state.getAllConversations)

  // 初始加载
  useEffect(() => {
    const init = async () => {
      if (isInitializedRef.current) return
      
      try {
        // 加载应用设置（确保 ChatWindow 启动时加载已保存的模型配置）
        const { loadSettings } = useSettingsStore.getState()
        await loadSettings()
        
        // 加载角色数据
        const { loadRoles } = useRoleStore.getState()
        await loadRoles()
        
        // 加载会话数据
        const savedConversations = await loadAllConversations()
        if (savedConversations.length > 0) {
          loadConversations(savedConversations)
        } else {
          // 如果没有保存的会话，创建一个默认会话
          const { createConversation } = useChatStore.getState()
          createConversation()
        }
        isInitializedRef.current = true
      } catch (error) {
        console.error('初始化持久化失败:', error)
        // 出错时创建默认会话
        const { createConversation } = useChatStore.getState()
        createConversation()
        isInitializedRef.current = true
      }
    }
    
    init()
  }, [loadConversations])

  // 自动保存（debounce）
  useEffect(() => {
    if (!isInitializedRef.current) return
    
    // 清除之前的定时器
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }
    
    // 设置新的定时器
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        const allConversations = getAllConversations()
        if (allConversations.length > 0) {
          await saveAllConversations(allConversations)
        }
      } catch (error) {
        console.error('自动保存失败:', error)
      }
    }, SAVE_DEBOUNCE_MS)
    
    // 清理函数
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [conversations, getAllConversations])

  // 立即保存方法（用于应用关闭前）
  const saveImmediately = useCallback(async () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }
    
    try {
      const allConversations = getAllConversations()
      if (allConversations.length > 0) {
        await saveAllConversations(allConversations)
      }
    } catch (error) {
      console.error('立即保存失败:', error)
    }
  }, [getAllConversations])

  // 删除会话文件
  const deleteConversation = useCallback(async (id: string) => {
    try {
      await deleteConversationFile(id)
    } catch (error) {
      console.error('删除会话文件失败:', error)
    }
  }, [])

  return {
    saveImmediately,
    deleteConversation,
  }
}
