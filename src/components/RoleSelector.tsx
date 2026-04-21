import { useState, useRef, useEffect } from 'react'
import { useRoleStore, type Role } from '../stores/roleStore'

interface RoleSelectorProps {
  onOpenRoleManager: () => void
}

export default function RoleSelector({ onOpenRoleManager }: RoleSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  
  const { roles, currentRoleId, setCurrentRole, getCurrentRole } = useRoleStore()
  
  const currentRole = getCurrentRole()
  
  // 点击外部关闭下拉
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])
  
  // 分组角色
  const builtinRoles = roles.filter((r) => r.isBuiltin)
  const customRoles = roles.filter((r) => !r.isBuiltin)
  
  const handleSelectRole = (roleId: string | null) => {
    setCurrentRole(roleId)
    setIsOpen(false)
  }
  
  return (
    <div className="relative" ref={dropdownRef}>
      {/* 当前角色显示按钮 */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 bg-[var(--bg-primary)] hover:bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg text-sm text-[var(--text-primary)] transition-colors"
      >
        <span className="text-base">{currentRole?.icon || '💬'}</span>
        <span className="max-w-[100px] truncate">
          {currentRole?.name || '无角色'}
        </span>
        <svg
          className={`w-3 h-3 text-[var(--text-secondary)] transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      
      {/* 下拉菜单 */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-56 bg-[#2a2a3e] border border-[#3a3a4e] rounded-lg shadow-xl z-50 overflow-hidden">
          {/* 无角色选项 */}
          <button
            onClick={() => handleSelectRole(null)}
            className={`w-full px-3 py-2 text-left text-sm transition-colors flex items-center gap-2 ${
              currentRoleId === null
                ? 'bg-[#3b82f6]/20 text-[#3b82f6]'
                : 'text-[#e0e0e0] hover:bg-[#3a3a5e]'
            }`}
          >
            <span className="text-base">💬</span>
            <span>无角色</span>
            {currentRoleId === null && (
              <svg className="w-4 h-4 ml-auto flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>
          
          {/* 内置角色组 */}
          {builtinRoles.length > 0 && (
            <>
              <div className="px-3 py-1.5 text-xs font-medium text-[#888] bg-[#1a1a2e] border-t border-[#3a3a4e]">
                内置角色
              </div>
              {builtinRoles.map((role) => (
                <RoleItem
                  key={role.id}
                  role={role}
                  isSelected={currentRoleId === role.id}
                  onSelect={() => handleSelectRole(role.id)}
                />
              ))}
            </>
          )}
          
          {/* 自定义角色组 */}
          {customRoles.length > 0 && (
            <>
              <div className="px-3 py-1.5 text-xs font-medium text-[#888] bg-[#1a1a2e] border-t border-[#3a3a4e]">
                自定义角色
              </div>
              {customRoles.map((role) => (
                <RoleItem
                  key={role.id}
                  role={role}
                  isSelected={currentRoleId === role.id}
                  onSelect={() => handleSelectRole(role.id)}
                />
              ))}
            </>
          )}
          
          {/* 管理角色按钮 */}
          <div className="border-t border-[#3a3a4e] p-2">
            <button
              onClick={() => {
                setIsOpen(false)
                onOpenRoleManager()
              }}
              className="w-full px-3 py-2 text-sm text-[#888] hover:text-[#e0e0e0] hover:bg-[#3a3a5e] rounded transition-colors flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              管理角色
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// 角色项组件
interface RoleItemProps {
  role: Role
  isSelected: boolean
  onSelect: () => void
}

function RoleItem({ role, isSelected, onSelect }: RoleItemProps) {
  return (
    <button
      onClick={onSelect}
      className={`w-full px-3 py-2 text-left text-sm transition-colors flex items-center gap-2 ${
        isSelected
          ? 'bg-[#3b82f6]/20 text-[#3b82f6]'
          : 'text-[#e0e0e0] hover:bg-[#3a3a5e]'
      }`}
      title={role.description}
    >
      <span className="text-base">{role.icon}</span>
      <div className="flex-1 min-w-0">
        <div className="truncate font-medium">{role.name}</div>
        <div className="text-xs text-[#888] truncate">{role.description}</div>
      </div>
      {isSelected && (
        <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      )}
    </button>
  )
}
