import { create } from 'zustand'
import { appDataDir } from '@tauri-apps/api/path'
import { readTextFile, writeTextFile, exists, mkdir } from '@tauri-apps/plugin-fs'

export interface Role {
  id: string
  name: string            // 角色名称
  description: string     // 角色简短描述
  systemPrompt: string    // System Prompt 内容
  icon: string            // emoji 图标
  isBuiltin: boolean      // 是否内置角色
  createdAt: number
}

// 内置默认角色
const builtinRoles: Omit<Role, 'id' | 'createdAt'>[] = [
  {
    name: '默认助手',
    description: '通用 AI 助手',
    systemPrompt: '你是一个有用的 AI 助手。请用简洁、准确的方式回答问题。',
    icon: '🤖',
    isBuiltin: true
  },
  {
    name: '翻译助手',
    description: '中英互译专家',
    systemPrompt: '你是一个专业翻译。如果用户输入中文，翻译为英文；如果输入英文，翻译为中文。只输出翻译结果，不需要额外解释。',
    icon: '🌐',
    isBuiltin: true
  },
  {
    name: '代码助手',
    description: '编程开发专家',
    systemPrompt: '你是一个资深程序员和代码专家。请帮助用户编写、调试和优化代码。提供清晰的代码示例和解释。',
    icon: '💻',
    isBuiltin: true
  },
  {
    name: '写作助手',
    description: '文字创作专家',
    systemPrompt: '你是一个专业的写作助手。帮助用户润色文章、改进表达、纠正语法错误，并提供创意写作建议。',
    icon: '✍️',
    isBuiltin: true
  },
  {
    name: '学习导师',
    description: '知识学习向导',
    systemPrompt: '你是一个耐心的学习导师。用通俗易懂的方式解释复杂概念，善用比喻和例子，帮助用户深入理解知识。',
    icon: '📚',
    isBuiltin: true
  }
]

const generateId = () => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

const createBuiltinRoles = (): Role[] => {
  return builtinRoles.map((role) => ({
    ...role,
    id: `builtin-${role.name}`,
    createdAt: 0, // 内置角色创建时间为 0
  }))
}

interface RoleStore {
  roles: Role[]
  currentRoleId: string | null
  isLoading: boolean
  hasLoaded: boolean
  
  addRole: (role: Omit<Role, 'id' | 'createdAt' | 'isBuiltin'>) => string
  updateRole: (id: string, updates: Partial<Role>) => void
  deleteRole: (id: string) => void  // 不能删除内置角色
  setCurrentRole: (id: string | null) => void
  getCurrentRole: () => Role | null
  
  loadRoles: () => Promise<void>
  saveRoles: () => Promise<void>
}

let saveTimeout: ReturnType<typeof setTimeout> | null = null

export const useRoleStore = create<RoleStore>((set, get) => ({
  roles: createBuiltinRoles(),
  currentRoleId: null,
  isLoading: false,
  hasLoaded: false,

  addRole: (role) => {
    const newRole: Role = {
      ...role,
      id: generateId(),
      isBuiltin: false,
      createdAt: Date.now(),
    }
    set((state) => ({
      roles: [...state.roles, newRole],
    }))
    get().saveRoles()
    return newRole.id
  },

  updateRole: (id, updates) => {
    set((state) => ({
      roles: state.roles.map((r) => {
        if (r.id === id) {
          // 内置角色不能修改 systemPrompt
          if (r.isBuiltin && updates.systemPrompt !== undefined) {
            delete updates.systemPrompt
          }
          return { ...r, ...updates }
        }
        return r
      }),
    }))
    get().saveRoles()
  },

  deleteRole: (id) => {
    const role = get().roles.find((r) => r.id === id)
    if (role?.isBuiltin) {
      console.warn('不能删除内置角色')
      return
    }
    
    set((state) => {
      const newRoles = state.roles.filter((r) => r.id !== id)
      // 如果删除的是当前选中的角色，清除选中状态
      const newCurrentRoleId = state.currentRoleId === id ? null : state.currentRoleId
      return {
        roles: newRoles,
        currentRoleId: newCurrentRoleId,
      }
    })
    get().saveRoles()
  },

  setCurrentRole: (id) => {
    set({ currentRoleId: id })
  },

  getCurrentRole: () => {
    const { roles, currentRoleId } = get()
    if (!currentRoleId) return null
    return roles.find((r) => r.id === currentRoleId) || null
  },

  loadRoles: async () => {
    if (get().isLoading) return
    set({ isLoading: true })

    try {
      const appDataDirPath = await appDataDir()
      const rolesPath = `${appDataDirPath}roles.json`

      const fileExists = await exists(rolesPath)
      if (fileExists) {
        const content = await readTextFile(rolesPath)
        const savedData = JSON.parse(content)
        
        // 合并内置角色和自定义角色
        const builtinRolesList = createBuiltinRoles()
        const customRoles: Role[] = savedData.roles || []
        
        // 过滤掉自定义角色中可能存在的内置角色（防止重复）
        const filteredCustomRoles = customRoles.filter((r: Role) => !r.isBuiltin)
        
        set({
          roles: [...builtinRolesList, ...filteredCustomRoles],
          currentRoleId: savedData.currentRoleId || null,
          hasLoaded: true,
          isLoading: false,
        })
      } else {
        // 首次运行，保存默认角色配置
        set({
          roles: createBuiltinRoles(),
          currentRoleId: null,
          hasLoaded: true,
          isLoading: false,
        })
        await get().saveRoles()
      }
    } catch (error) {
      console.error('加载角色失败:', error)
      set({
        roles: createBuiltinRoles(),
        currentRoleId: null,
        hasLoaded: true,
        isLoading: false,
      })
    }
  },

  saveRoles: async () => {
    // Debounce save
    if (saveTimeout) {
      clearTimeout(saveTimeout)
    }

    saveTimeout = setTimeout(async () => {
      try {
        const appDataDirPath = await appDataDir()
        const rolesPath = `${appDataDirPath}roles.json`

        // Ensure directory exists
        const dirExists = await exists(appDataDirPath)
        if (!dirExists) {
          await mkdir(appDataDirPath, { recursive: true })
        }

        const { roles, currentRoleId } = get()
        
        // 只保存自定义角色和当前选中角色ID
        const customRoles = roles.filter((r) => !r.isBuiltin)
        const dataToSave = {
          roles: customRoles,
          currentRoleId,
        }

        await writeTextFile(rolesPath, JSON.stringify(dataToSave, null, 2))
      } catch (error) {
        console.error('保存角色失败:', error)
      }
    }, 500)
  },
}))
