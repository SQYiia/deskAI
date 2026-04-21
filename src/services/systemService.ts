import { invoke } from '@tauri-apps/api/core'

/**
 * 获取开机自启动状态
 */
export async function getAutostartStatus(): Promise<boolean> {
  try {
    return await invoke('get_autostart_status')
  } catch (error) {
    console.error('获取自启动状态失败:', error)
    return false
  }
}

/**
 * 设置开机自启动
 * @param enabled 是否启用
 */
export async function setAutostart(enabled: boolean): Promise<void> {
  try {
    await invoke('set_autostart', { enabled })
  } catch (error) {
    console.error('设置自启动失败:', error)
    throw error
  }
}

/**
 * 发送剪贴板内容到聊天窗口
 */
export async function sendClipboardToChat(): Promise<void> {
  try {
    await invoke('send_clipboard_to_chat')
  } catch (error) {
    console.error('发送剪贴板内容失败:', error)
    throw error
  }
}
