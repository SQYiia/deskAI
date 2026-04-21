import { save } from '@tauri-apps/plugin-dialog'
import { writeTextFile } from '@tauri-apps/plugin-fs'
import type { Conversation } from '../stores/chatStore'

export type ExportFormat = 'markdown' | 'txt' | 'json'

/**
 * 格式化日期
 */
function formatDate(timestamp: number): string {
  const date = new Date(timestamp)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

/**
 * 导出为 Markdown 格式
 */
function exportToMarkdown(conversation: Conversation): string {
  const date = formatDate(conversation.createdAt)
  let content = `# ${conversation.title}\n`
  content += `日期：${date}\n\n`

  for (const message of conversation.messages) {
    if (message.role === 'user') {
      content += `## 用户\n\n${message.content}\n\n`
    } else if (message.role === 'assistant') {
      content += `## AI 助手\n\n${message.content}\n\n`
    }
  }

  return content
}

/**
 * 导出为 TXT 格式
 */
function exportToTxt(conversation: Conversation): string {
  const date = formatDate(conversation.createdAt)
  let content = `${conversation.title}\n`
  content += `日期：${date}\n`
  content += `---\n\n`

  for (const message of conversation.messages) {
    if (message.role === 'user') {
      content += `用户: ${message.content}\n\n`
    } else if (message.role === 'assistant') {
      content += `AI: ${message.content}\n\n`
    }
  }

  return content
}

/**
 * 导出为 JSON 格式
 */
function exportToJson(conversation: Conversation): string {
  const exportData = {
    id: conversation.id,
    title: conversation.title,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
    model: conversation.model,
    messages: conversation.messages.map((msg) => ({
      id: msg.id,
      role: msg.role,
      content: msg.content,
      timestamp: msg.timestamp,
      promptTokens: msg.promptTokens,
      completionTokens: msg.completionTokens,
      totalTokens: msg.totalTokens,
    })),
  }

  return JSON.stringify(exportData, null, 2)
}

/**
 * 获取文件扩展名
 */
function getFileExtension(format: ExportFormat): string {
  switch (format) {
    case 'markdown':
      return 'md'
    case 'txt':
      return 'txt'
    case 'json':
      return 'json'
    default:
      return 'txt'
  }
}

/**
 * 获取文件过滤器
 */
function getFileFilter(format: ExportFormat) {
  switch (format) {
    case 'markdown':
      return { name: 'Markdown', extensions: ['md', 'markdown'] }
    case 'txt':
      return { name: 'Text', extensions: ['txt'] }
    case 'json':
      return { name: 'JSON', extensions: ['json'] }
    default:
      return { name: 'All Files', extensions: ['*'] }
  }
}

/**
 * 导出对话
 */
export async function exportConversation(
  conversation: Conversation,
  format: ExportFormat,
  defaultDir?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // 生成默认文件名
    const timestamp = new Date().getTime()
    const sanitizedTitle = conversation.title.replace(/[\\/:*?"<>|]/g, '_')
    const defaultName = `${sanitizedTitle}_${timestamp}.${getFileExtension(format)}`

    // 显示保存对话框
    const filePath = await save({
      defaultPath: defaultDir ? `${defaultDir}/${defaultName}` : defaultName,
      filters: [getFileFilter(format)],
    })

    if (!filePath) {
      // 用户取消了保存
      return { success: false }
    }

    // 根据格式生成内容
    let content: string
    switch (format) {
      case 'markdown':
        content = exportToMarkdown(conversation)
        break
      case 'txt':
        content = exportToTxt(conversation)
        break
      case 'json':
        content = exportToJson(conversation)
        break
      default:
        content = exportToTxt(conversation)
    }

    // 写入文件
    await writeTextFile(filePath, content)

    return { success: true }
  } catch (error) {
    console.error('导出失败:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : '未知错误',
    }
  }
}
