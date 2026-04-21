import { exists, mkdir, readTextFile, writeTextFile, remove } from '@tauri-apps/plugin-fs'
import { appDataDir, join } from '@tauri-apps/api/path'
import type { Conversation } from '../stores/chatStore'

const CONVERSATIONS_DIR = 'conversations'

// 获取会话存储目录路径
async function getConversationsDir(): Promise<string> {
  const appDir = await appDataDir()
  return await join(appDir, CONVERSATIONS_DIR)
}

// 确保目录存在
async function ensureDir(dirPath: string): Promise<void> {
  const dirExists = await exists(dirPath)
  if (!dirExists) {
    await mkdir(dirPath, { recursive: true })
  }
}

// 保存单个会话到文件
export async function saveConversation(conversation: Conversation): Promise<void> {
  try {
    const dirPath = await getConversationsDir()
    await ensureDir(dirPath)
    
    const filePath = await join(dirPath, `${conversation.id}.json`)
    const content = JSON.stringify(conversation, null, 2)
    await writeTextFile(filePath, content)
  } catch (error) {
    console.error('保存会话失败:', error)
    throw error
  }
}

// 从文件加载单个会话
export async function loadConversation(id: string): Promise<Conversation | null> {
  try {
    const dirPath = await getConversationsDir()
    const filePath = await join(dirPath, `${id}.json`)
    
    const fileExists = await exists(filePath)
    if (!fileExists) {
      return null
    }
    
    const content = await readTextFile(filePath)
    return JSON.parse(content) as Conversation
  } catch (error) {
    console.error(`加载会话 ${id} 失败:`, error)
    return null
  }
}

// 删除会话文件
export async function deleteConversationFile(id: string): Promise<void> {
  try {
    const dirPath = await getConversationsDir()
    const filePath = await join(dirPath, `${id}.json`)
    
    const fileExists = await exists(filePath)
    if (fileExists) {
      await remove(filePath)
    }
  } catch (error) {
    console.error(`删除会话文件 ${id} 失败:`, error)
    throw error
  }
}

// 加载所有会话
export async function loadAllConversations(): Promise<Conversation[]> {
  try {
    const dirPath = await getConversationsDir()
    const dirExists = await exists(dirPath)
    
    if (!dirExists) {
      return []
    }

    // 读取目录下的所有文件
    const { readDir } = await import('@tauri-apps/plugin-fs')
    const entries = await readDir(dirPath)
    
    const conversations: Conversation[] = []
    
    for (const entry of entries) {
      if (entry.name?.endsWith('.json')) {
        const id = entry.name.replace('.json', '')
        const conversation = await loadConversation(id)
        if (conversation) {
          conversations.push(conversation)
        }
      }
    }
    
    // 按更新时间排序
    return conversations.sort((a, b) => b.updatedAt - a.updatedAt)
  } catch (error) {
    console.error('加载所有会话失败:', error)
    return []
  }
}

// 保存所有会话
export async function saveAllConversations(conversations: Conversation[]): Promise<void> {
  try {
    const dirPath = await getConversationsDir()
    await ensureDir(dirPath)
    
    // 保存每个会话
    for (const conversation of conversations) {
      await saveConversation(conversation)
    }
    
    // 清理已删除的会话文件
    const { readDir } = await import('@tauri-apps/plugin-fs')
    const entries = await readDir(dirPath)
    const validIds = new Set(conversations.map(c => c.id))
    
    for (const entry of entries) {
      if (entry.name?.endsWith('.json')) {
        const id = entry.name.replace('.json', '')
        if (!validIds.has(id)) {
          const filePath = await join(dirPath, entry.name)
          await remove(filePath)
        }
      }
    }
  } catch (error) {
    console.error('保存所有会话失败:', error)
    throw error
  }
}
