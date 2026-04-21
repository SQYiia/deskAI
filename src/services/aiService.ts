import { invoke } from '@tauri-apps/api/core'

export interface ProxyConfig {
  proxyType: 'http' | 'socks5'
  host: string
  port: number
}

export interface ChatConfig {
  baseUrl: string
  apiKey: string
  model: string
  temperature?: number
  maxTokens?: number
  topP?: number
  proxy?: ProxyConfig
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

// 默认配置（用于测试）
export const defaultConfig: ChatConfig = {
  baseUrl: 'https://api.openai.com',
  apiKey: '',
  model: 'gpt-3.5-turbo',
  temperature: 0.7,
  maxTokens: 2048,
  topP: 1.0,
}

/**
 * 发送聊天消息（流式）
 * @param messages 消息列表
 * @param config API 配置
 */
export async function sendChatMessage(
  messages: ChatMessage[],
  config: ChatConfig
): Promise<void> {
  try {
    // 构建代理配置（如果存在）
    const proxy = config.proxy
      ? {
          proxy_type: config.proxy.proxyType,
          host: config.proxy.host,
          port: config.proxy.port,
        }
      : undefined

    await invoke('chat_completion', {
      messages,
      config: {
        base_url: config.baseUrl,
        api_key: config.apiKey,
        model: config.model,
        temperature: config.temperature,
        max_tokens: config.maxTokens,
        top_p: config.topP,
      },
      proxy,
    })
  } catch (error) {
    console.error('Failed to send message:', error)
    throw error
  }
}

/**
 * 停止当前生成
 */
export async function stopGeneration(): Promise<void> {
  try {
    await invoke('stop_generation')
  } catch (error) {
    console.error('Failed to stop generation:', error)
    throw error
  }
}
