import { useState, useEffect, useCallback } from 'react'
import { invoke } from '@tauri-apps/api/core'

/**
 * 开机自启管理 Hook
 * 
 * 提供获取和设置开机自启状态的功能
 */
export function useAutostart() {
  const [isEnabled, setIsEnabled] = useState<boolean>(false)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  // 获取当前自启状态
  const fetchStatus = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      const status = await invoke<boolean>('get_autostart_status')
      setIsEnabled(status)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to get autostart status'
      setError(errorMsg)
      console.error('Failed to get autostart status:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // 设置自启状态
  const setAutostart = useCallback(async (enabled: boolean) => {
    try {
      setIsLoading(true)
      setError(null)
      await invoke('set_autostart', { enabled })
      setIsEnabled(enabled)
      return true
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to set autostart status'
      setError(errorMsg)
      console.error('Failed to set autostart status:', err)
      return false
    } finally {
      setIsLoading(false)
    }
  }, [])

  // 切换自启状态
  const toggleAutostart = useCallback(async () => {
    return setAutostart(!isEnabled)
  }, [isEnabled, setAutostart])

  // 初始化时获取状态
  useEffect(() => {
    fetchStatus()
  }, [fetchStatus])

  return {
    isEnabled,
    isLoading,
    error,
    setAutostart,
    toggleAutostart,
    refreshStatus: fetchStatus,
  }
}

export default useAutostart
