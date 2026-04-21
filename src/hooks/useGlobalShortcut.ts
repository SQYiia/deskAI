import { useEffect } from 'react'
import { listen, Event } from '@tauri-apps/api/event'

interface UseGlobalShortcutOptions {
  onClipboardSend?: (content: string) => void
  onNewChat?: () => void
}

/**
 * 全局快捷键和系统事件监听 Hook
 * 
 * 监听的事件：
 * - clipboard-send: 当用户按下 Alt+Q 时触发，包含剪贴板文本内容
 * - new-chat: 当用户从托盘菜单选择"新建对话"时触发
 */
export function useGlobalShortcut(options: UseGlobalShortcutOptions = {}) {
  const { onClipboardSend, onNewChat } = options

  useEffect(() => {
    // 监听剪贴板发送事件
    const unlistenClipboard = listen<string>('clipboard-send', (event: Event<string>) => {
      console.log('Received clipboard content:', event.payload)
      if (onClipboardSend) {
        onClipboardSend(event.payload)
      }
    })

    // 监听新建对话事件
    const unlistenNewChat = listen('new-chat', () => {
      console.log('Received new-chat event')
      if (onNewChat) {
        onNewChat()
      }
    })

    return () => {
      unlistenClipboard.then(fn => fn())
      unlistenNewChat.then(fn => fn())
    }
  }, [onClipboardSend, onNewChat])
}

export default useGlobalShortcut
