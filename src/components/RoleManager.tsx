import { useState } from 'react'
import { useRoleStore, type Role } from '../stores/roleStore'

interface RoleManagerProps {
  isOpen: boolean
  onClose: () => void
}

export default function RoleManager({ isOpen, onClose }: RoleManagerProps) {
  const { roles, addRole, updateRole, deleteRole, currentRoleId, setCurrentRole } = useRoleStore()
  const [editingRole, setEditingRole] = useState<Role | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  
  // 分组角色
  const builtinRoles = roles.filter((r) => r.isBuiltin)
  const customRoles = roles.filter((r) => !r.isBuiltin)
  
  if (!isOpen) return null
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[85vh] bg-[#1a1a2e] rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {/* 头部 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#3a3a4e]">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">角色管理</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#2a2a3e] transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        {/* 内容区域 */}
        <div className="flex-1 overflow-hidden flex">
          {/* 左侧角色列表 */}
          <div className="w-64 border-r border-[#3a3a4e] overflow-y-auto">
            {/* 新建角色按钮 */}
            <div className="p-4">
              <button
                onClick={() => {
                  setIsCreating(true)
                  setEditingRole(null)
                }}
                className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                新建角色
              </button>
            </div>
            
            {/* 内置角色 */}
            <div className="px-4 py-2 text-xs font-medium text-[#888] bg-[#1a1a2e]">
              内置角色
            </div>
            {builtinRoles.map((role) => (
              <RoleListItem
                key={role.id}
                role={role}
                isSelected={editingRole?.id === role.id}
                isActive={currentRoleId === role.id}
                onClick={() => {
                  setEditingRole(role)
                  setIsCreating(false)
                }}
              />
            ))}
            
            {/* 自定义角色 */}
            {customRoles.length > 0 && (
              <>
                <div className="px-4 py-2 text-xs font-medium text-[#888] bg-[#1a1a2e] border-t border-[#3a3a4e]">
                  自定义角色
                </div>
                {customRoles.map((role) => (
                  <RoleListItem
                    key={role.id}
                    role={role}
                    isSelected={editingRole?.id === role.id}
                    isActive={currentRoleId === role.id}
                    onClick={() => {
                      setEditingRole(role)
                      setIsCreating(false)
                    }}
                  />
                ))}
              </>
            )}
          </div>
          
          {/* 右侧编辑区域 */}
          <div className="flex-1 overflow-y-auto p-6">
            {isCreating ? (
              <RoleEditForm
                role={null}
                onSave={(data) => {
                  const id = addRole(data)
                  setIsCreating(false)
                  setEditingRole(roles.find((r) => r.id === id) || null)
                }}
                onCancel={() => setIsCreating(false)}
              />
            ) : editingRole ? (
              <RoleEditForm
                role={editingRole}
                onSave={(data) => {
                  updateRole(editingRole.id, data)
                  setEditingRole({ ...editingRole, ...data })
                }}
                onDelete={!editingRole.isBuiltin ? () => {
                  deleteRole(editingRole.id)
                  setEditingRole(null)
                } : undefined}
                onActivate={() => {
                  setCurrentRole(editingRole.id)
                }}
                isActive={currentRoleId === editingRole.id}
              />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-[#888]">
                <svg className="w-16 h-16 mb-4 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <p>选择一个角色进行编辑，或创建新角色</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// 角色列表项
interface RoleListItemProps {
  role: Role
  isSelected: boolean
  isActive: boolean
  onClick: () => void
}

function RoleListItem({ role, isSelected, isActive, onClick }: RoleListItemProps) {
  return (
    <button
      onClick={onClick}
      className={`w-full px-4 py-3 text-left transition-colors flex items-center gap-3 ${
        isSelected
          ? 'bg-[#3b82f6]/20 text-[#3b82f6]'
          : 'text-[#e0e0e0] hover:bg-[#2a2a3e]'
      }`}
    >
      <span className="text-lg">{role.icon}</span>
      <div className="flex-1 min-w-0">
        <div className="truncate font-medium text-sm">{role.name}</div>
        <div className="text-xs text-[#888] truncate">{role.description}</div>
      </div>
      {isActive && (
        <span className="text-xs px-2 py-0.5 bg-green-500/20 text-green-400 rounded-full">
          使用中
        </span>
      )}
    </button>
  )
}

// 角色编辑表单
interface RoleEditFormProps {
  role: Role | null
  onSave: (data: Omit<Role, 'id' | 'createdAt' | 'isBuiltin'>) => void
  onCancel?: () => void
  onDelete?: () => void
  onActivate?: () => void
  isActive?: boolean
}

function RoleEditForm({ role, onSave, onCancel, onDelete, onActivate, isActive }: RoleEditFormProps) {
  const [formData, setFormData] = useState({
    name: role?.name || '',
    description: role?.description || '',
    icon: role?.icon || '🤖',
    systemPrompt: role?.systemPrompt || '',
  })
  const [showPreview, setShowPreview] = useState(false)
  
  const isBuiltin = role?.isBuiltin || false
  const isValid = formData.name.trim() && formData.systemPrompt.trim()
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isValid) {
      onSave(formData)
    }
  }
  
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-[var(--text-primary)]">
          {role ? '编辑角色' : '新建角色'}
        </h3>
        {role && !isBuiltin && onActivate && (
          <button
            type="button"
            onClick={onActivate}
            disabled={isActive}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              isActive
                ? 'bg-green-500/20 text-green-400 cursor-default'
                : 'bg-blue-600 hover:bg-blue-500 text-white'
            }`}
          >
            {isActive ? '当前使用中' : '使用此角色'}
          </button>
        )}
      </div>
      
      {/* 名称 */}
      <div>
        <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
          角色名称
        </label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          disabled={isBuiltin}
          className="w-full px-3 py-2 bg-[#2a2a3e] border border-[#3a3a4e] rounded-lg text-[var(--text-primary)] placeholder-[#666] focus:outline-none focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          placeholder="输入角色名称"
        />
      </div>
      
      {/* 描述 */}
      <div>
        <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
          简短描述
        </label>
        <input
          type="text"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          disabled={isBuiltin}
          className="w-full px-3 py-2 bg-[#2a2a3e] border border-[#3a3a4e] rounded-lg text-[var(--text-primary)] placeholder-[#666] focus:outline-none focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          placeholder="描述这个角色的用途"
        />
      </div>
      
      {/* 图标 */}
      <div>
        <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
          图标 (Emoji)
        </label>
        <input
          type="text"
          value={formData.icon}
          onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
          disabled={isBuiltin}
          className="w-16 px-3 py-2 bg-[#2a2a3e] border border-[#3a3a4e] rounded-lg text-[var(--text-primary)] text-center text-xl focus:outline-none focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          placeholder="🤖"
          maxLength={2}
        />
        <p className="mt-1 text-xs text-[#888]">输入一个 emoji 作为角色图标</p>
      </div>
      
      {/* System Prompt */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-sm font-medium text-[var(--text-secondary)]">
            System Prompt
          </label>
          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            className="text-xs text-blue-400 hover:text-blue-300"
          >
            {showPreview ? '隐藏预览' : '显示预览'}
          </button>
        </div>
        <textarea
          value={formData.systemPrompt}
          onChange={(e) => setFormData({ ...formData, systemPrompt: e.target.value })}
          disabled={isBuiltin}
          rows={6}
          className="w-full px-3 py-2 bg-[#2a2a3e] border border-[#3a3a4e] rounded-lg text-[var(--text-primary)] placeholder-[#666] focus:outline-none focus:border-blue-500 resize-none disabled:opacity-50 disabled:cursor-not-allowed"
          placeholder="输入 System Prompt，定义这个角色的行为和特征..."
        />
        {isBuiltin && (
          <p className="mt-1 text-xs text-[#888]">内置角色的 System Prompt 不可编辑</p>
        )}
      </div>
      
      {/* 预览 */}
      {showPreview && (
        <div className="p-4 bg-[#2a2a3e] rounded-lg border border-[#3a3a4e]">
          <h4 className="text-xs font-medium text-[#888] mb-2">预览</h4>
          <div className="flex items-start gap-3">
            <span className="text-2xl">{formData.icon}</span>
            <div>
              <div className="font-medium text-[var(--text-primary)]">{formData.name || '角色名称'}</div>
              <div className="text-sm text-[var(--text-secondary)]">{formData.description || '角色描述'}</div>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-[#3a3a4e]">
            <div className="text-xs text-[#888] mb-1">System Prompt:</div>
            <div className="text-sm text-[var(--text-secondary)] whitespace-pre-wrap">
              {formData.systemPrompt || '（空）'}
            </div>
          </div>
        </div>
      )}
      
      {/* 操作按钮 */}
      <div className="flex items-center justify-between pt-4 border-t border-[#3a3a4e]">
        <div>
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="px-4 py-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors text-sm"
            >
              删除角色
            </button>
          )}
        </div>
        <div className="flex items-center gap-3">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#2a2a3e] rounded-lg transition-colors text-sm"
            >
              取消
            </button>
          )}
          {!isBuiltin && (
            <button
              type="submit"
              disabled={!isValid}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors text-sm"
            >
              {role ? '保存' : '创建'}
            </button>
          )}
        </div>
      </div>
    </form>
  )
}
