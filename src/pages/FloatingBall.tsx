import { useState, useRef, useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { getCurrentWindow, currentMonitor } from '@tauri-apps/api/window'
import { WebviewWindow } from '@tauri-apps/api/webviewWindow'
import { PhysicalPosition, PhysicalSize } from '@tauri-apps/api/dpi'
import { exit } from '@tauri-apps/plugin-process'

function FloatingBall() {
  const { t } = useTranslation()
  const [isHovered, setIsHovered] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  
  // 拖拽相关状态
  const dragState = useRef({
    mouseDownTime: 0,
    mouseDownX: 0,
    mouseDownY: 0,
  })
  
  const menuRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const ballRef = useRef<HTMLDivElement>(null)

  // 关闭菜单并恢复窗口大小
  const closeMenu = useCallback(async () => {
    setShowMenu(false)
    const window = getCurrentWindow()
    await new Promise(resolve => setTimeout(resolve, 50))
    await window.setSize(new PhysicalSize(80, 80))
  }, [])

  // 去除窗口阴影
  useEffect(() => {
    const window = getCurrentWindow()
    window.setShadow(false).catch(err => console.warn('setShadow failed:', err))
  }, [])

  // 点击外部关闭菜单
  useEffect(() => {
    const handleClickOutside = async (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        await closeMenu()
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [closeMenu])

  // 边缘吸附功能
  const snapToEdge = useCallback(async () => {
    const window = getCurrentWindow()
    const position = await window.outerPosition()
    const size = await window.outerSize()
    
    // 获取当前显示器信息
    const monitor = await currentMonitor()
    
    if (!monitor) return
    
    const screenX = monitor.position.x
    const screenY = monitor.position.y
    const screenWidth = monitor.size.width
    const screenHeight = monitor.size.height
    
    const windowWidth = size.width
    const windowHeight = size.height
    
    const currentX = position.x
    const currentY = position.y
    
    let newX = currentX
    let newY = currentY
    const snapThreshold = 20
    
    // 检查左边缘
    if (currentX - screenX < snapThreshold) {
      newX = screenX
    }
    // 检查右边缘
    else if (screenX + screenWidth - (currentX + windowWidth) < snapThreshold) {
      newX = screenX + screenWidth - windowWidth
    }
    
    // 检查上边缘
    if (currentY - screenY < snapThreshold) {
      newY = screenY
    }
    // 检查下边缘
    else if (screenY + screenHeight - (currentY + windowHeight) < snapThreshold) {
      newY = screenY + screenHeight - windowHeight
    }
    
    // 如果位置有变化，执行吸附动画
    if (newX !== currentX || newY !== currentY) {
      const newPosition = new PhysicalPosition(newX, newY)
      await window.setPosition(newPosition)
    }
  }, [])

  // 切换聊天窗口显示/隐藏
  const toggleChatWindow = useCallback(async () => {
    try {
      const chatWindow = await WebviewWindow.getByLabel('chat-window')
      if (!chatWindow) return

      const isVisible = await chatWindow.isVisible()
      if (isVisible) {
        await chatWindow.hide()
        return
      }

      const ballWindow = getCurrentWindow()
      const ballPosition = await ballWindow.outerPosition()
      const ballSize = await ballWindow.outerSize()
      const chatWindowSize = await chatWindow.outerSize()

      const monitor = await currentMonitor()
      if (!monitor) {
        await chatWindow.show()
        await chatWindow.setFocus()
        return
      }

      const screenX = monitor.position.x
      const screenY = monitor.position.y
      const screenWidth = monitor.size.width
      const screenHeight = monitor.size.height
      const screenRight = screenX + screenWidth
      const screenBottom = screenY + screenHeight
      const chatWidth = chatWindowSize.width
      const chatHeight = chatWindowSize.height
      const margin = 10

      // 默认左侧弹出
      let chatX = ballPosition.x - chatWidth - margin
      let chatY = ballPosition.y - 100

      // 左侧超出 → 右侧
      if (chatX < screenX) {
        chatX = ballPosition.x + ballSize.width + margin
      }
      // 右侧也超出 → 贴右边
      if (chatX + chatWidth > screenRight) {
        chatX = screenRight - chatWidth - margin
      }

      // 垂直边界
      if (chatY < screenY) {
        chatY = screenY + margin
      }
      if (chatY + chatHeight > screenBottom) {
        chatY = screenBottom - chatHeight - margin
      }

      // 最终保证在屏幕内
      chatX = Math.max(screenX + margin, Math.min(chatX, screenRight - chatWidth - margin))
      chatY = Math.max(screenY + margin, Math.min(chatY, screenBottom - chatHeight - margin))

      await chatWindow.setPosition(new PhysicalPosition(chatX, chatY))
      await chatWindow.show()
      await chatWindow.setFocus()
    } catch (error) {
      console.error('Failed to toggle chat window:', error)
    }
  }, [])

  // 处理鼠标按下 - 开始拖拽
  const handleMouseDown = useCallback(async (e: React.MouseEvent) => {
    if (e.button === 2) return
    if (menuRef.current && menuRef.current.contains(e.target as Node)) return
    if (ballRef.current && !ballRef.current.contains(e.target as Node)) return

    dragState.current = {
      mouseDownTime: Date.now(),
      mouseDownX: e.screenX,
      mouseDownY: e.screenY,
    }

    if (showMenu) {
      await closeMenu()
    }

    try {
      const window = getCurrentWindow()
      await window.startDragging()

      const elapsed = Date.now() - dragState.current.mouseDownTime
      if (elapsed < 200) {
        await toggleChatWindow()
      } else {
        await snapToEdge()
      }
    } catch (error) {
      console.error('Drag failed:', error)
    }
  }, [showMenu, closeMenu, toggleChatWindow, snapToEdge])

  // 处理右键菜单
  const handleContextMenu = useCallback(async (e: React.MouseEvent) => {
    e.preventDefault()
    const window = getCurrentWindow()
    await window.setSize(new PhysicalSize(200, 300))
    setShowMenu(true)
  }, [])

  // 菜单项处理函数
  const handleNewChat = useCallback(async () => {
    await closeMenu()
    // 打开聊天窗口并触发新建对话（后续可以通过事件通知 ChatWindow）
    const chatWindow = await WebviewWindow.getByLabel('chat-window')
    if (chatWindow) {
      const isVisible = await chatWindow.isVisible()
      if (!isVisible) {
        await chatWindow.show()
      }
      await chatWindow.setFocus()
    }
  }, [closeMenu])

  const handleSettings = useCallback(async () => {
    await closeMenu()
    try {
      const settingsWindow = await WebviewWindow.getByLabel('settings')
      if (settingsWindow) {
        await settingsWindow.show()
        await settingsWindow.setFocus()
      }
    } catch (error) {
      console.error('打开设置窗口失败:', error)
    }
  }, [closeMenu])

  const handleExit = useCallback(async () => {
    await closeMenu()
    try {
      await exit(0)
    } catch (error) {
      console.error('Failed to exit:', error)
      // 备用方案：关闭当前窗口
      const window = getCurrentWindow()
      await window.close()
    }
  }, [closeMenu])

  return (
    <div 
      ref={containerRef}
      className="w-20 h-20 overflow-hidden flex items-center justify-center bg-transparent select-none"
      onMouseDown={handleMouseDown}
      onContextMenu={handleContextMenu}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 悬浮球主体 */}
      <div 
        ref={ballRef}
        className={`w-14 h-14 rounded-full flex items-center justify-center cursor-pointer
          bg-gradient-to-br from-blue-500/80 via-purple-500/80 to-pink-500/80
          backdrop-blur-sm
          shadow-[0_4px_20px_rgba(59,130,246,0.4)]
          border border-white/20
          transition-all duration-300 ease-out
          ${isHovered ? 'shadow-[0_8px_40px_rgba(59,130,246,0.6)]' : ''}
        `}
      >
        {/* AI 图标 */}
        <svg 
          className="w-7 h-7 text-white drop-shadow-md" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2" 
          strokeLinecap="round" 
          strokeLinejoin="round"
        >
          <path d="M12 2L2 7l10 5 10-5-10-5z" />
          <path d="M2 17l10 5 10-5" />
          <path d="M2 12l10 5 10-5" />
        </svg>
      </div>

      {/* 右键菜单 */}
      {showMenu && (
        <div 
          ref={menuRef}
          className="bg-gray-900/95 backdrop-blur-md rounded-xl shadow-2xl border border-white/10 py-2 min-w-[140px] z-50 pointer-events-auto"
          style={{
            position: 'fixed',
            top: '80px',
            left: '0px',
          }}
        >
          <button
            onClick={handleNewChat}
            className="w-full px-4 py-2.5 text-left text-sm text-white/90 
              hover:bg-white/10 transition-colors duration-150
              flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {t('floatingBall.newChat')}
          </button>
          <button
            onClick={handleSettings}
            className="w-full px-4 py-2.5 text-left text-sm text-white/90 
              hover:bg-white/10 transition-colors duration-150
              flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {t('floatingBall.settings')}
          </button>
          <div className="my-1 border-t border-white/10" />
          <button
            onClick={handleExit}
            className="w-full px-4 py-2.5 text-left text-sm text-red-400 
              hover:bg-red-500/20 transition-colors duration-150
              flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            {t('floatingBall.exit')}
          </button>
        </div>
      )}
    </div>
  )
}

export default FloatingBall
