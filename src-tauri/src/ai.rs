use futures_util::StreamExt;
use reqwest::Client;
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter};
use tokio::sync::broadcast;

// 代理配置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProxyConfig {
    pub proxy_type: String,
    pub host: String,
    pub port: u16,
}

// 请求配置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChatConfig {
    pub base_url: String,
    pub api_key: String,
    pub model: String,
    pub temperature: Option<f32>,
    pub max_tokens: Option<i32>,
    pub top_p: Option<f32>,
}

impl Default for ChatConfig {
    fn default() -> Self {
        Self {
            base_url: String::new(),
            api_key: String::new(),
            model: String::new(),
            temperature: Some(0.7),
            max_tokens: Some(2048),
            top_p: Some(1.0),
        }
    }
}

// 聊天消息
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChatMessage {
    pub role: String,
    pub content: String,
}

// OpenAI API 请求体
#[derive(Debug, Serialize)]
struct OpenAIRequest {
    model: String,
    messages: Vec<OpenAIMessage>,
    stream: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    temperature: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    max_tokens: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    top_p: Option<f32>,
}

#[derive(Debug, Serialize)]
struct OpenAIMessage {
    role: String,
    content: String,
}

// OpenAI API 流式响应
#[derive(Debug, Deserialize)]
struct OpenAIStreamResponse {
    choices: Vec<OpenAIChoice>,
    #[serde(default)]
    usage: Option<OpenAIUsage>,
}

#[derive(Debug, Deserialize)]
struct OpenAIChoice {
    delta: OpenAIDelta,
}

#[derive(Debug, Deserialize, Default)]
struct OpenAIDelta {
    #[serde(default)]
    content: Option<String>,
}

// Token 用量统计
#[derive(Debug, Deserialize)]
struct OpenAIUsage {
    prompt_tokens: i32,
    completion_tokens: i32,
    total_tokens: i32,
}

// 全局取消信号
lazy_static::lazy_static! {
    static ref CANCEL_TX: Mutex<Option<broadcast::Sender<()>>> = Mutex::new(None);
}

/// 发起聊天补全请求（流式）
#[tauri::command]
pub async fn chat_completion(
    app: AppHandle,
    messages: Vec<ChatMessage>,
    config: ChatConfig,
    proxy: Option<ProxyConfig>,
) -> Result<(), String> {
    // 创建取消通道
    let (tx, mut rx) = broadcast::channel(1);
    {
        let mut cancel_tx = CANCEL_TX.lock().map_err(|e| format!("Lock error: {}", e))?;
        *cancel_tx = Some(tx);
    }

    // 构建 HTTP 客户端，支持代理
    let mut client_builder = Client::builder();
    
    // 如果启用代理
    if let Some(proxy_config) = proxy {
        let proxy_url = format!("{}://{}:{}", proxy_config.proxy_type, proxy_config.host, proxy_config.port);
        match reqwest::Proxy::all(&proxy_url) {
            Ok(proxy) => {
                client_builder = client_builder.proxy(proxy);
            }
            Err(e) => {
                return Err(format!("Proxy configuration error: {}", e));
            }
        }
    }
    
    let client = client_builder.build().map_err(|e| format!("Client build error: {}", e))?;
    
    // 构建请求体
    let openai_messages: Vec<OpenAIMessage> = messages
        .into_iter()
        .map(|msg| OpenAIMessage {
            role: msg.role,
            content: msg.content,
        })
        .collect();

    let request_body = OpenAIRequest {
        model: config.model,
        messages: openai_messages,
        stream: true,
        temperature: config.temperature,
        max_tokens: config.max_tokens,
        top_p: config.top_p,
    };

    // 构建请求
    let url = format!("{}/v1/chat/completions", config.base_url.trim_end_matches('/'));
    let request = client
        .post(&url)
        .header("Authorization", format!("Bearer {}", config.api_key))
        .header("Content-Type", "application/json")
        .json(&request_body);

    // 发送请求
    let response = match request.send().await {
        Ok(resp) => resp,
        Err(e) => {
            let _ = app.emit("chat-stream-error", format!("网络请求失败: {}", e));
            return Err(format!("网络请求失败: {}", e));
        }
    };

    if !response.status().is_success() {
        let status = response.status();
        let error_text = response.text().await.unwrap_or_default();
        let error_msg = format!("API 错误 ({}): {}", status, error_text);
        let _ = app.emit("chat-stream-error", &error_msg);
        return Err(error_msg);
    }

    // 处理流式响应
    let mut stream = response.bytes_stream();
    let mut buffer = String::new();

    loop {
        tokio::select! {
            // 检查取消信号
            _ = rx.recv() => {
                let _ = app.emit("chat-stream-done", ());
                return Ok(());
            }
            // 读取流数据
            chunk = stream.next() => {
                match chunk {
                    Some(Ok(bytes)) => {
                        let text = String::from_utf8_lossy(&bytes);
                        buffer.push_str(&text);
                        
                        // 处理缓冲区中的完整行
                        while let Some(pos) = buffer.find('\n') {
                            let line = buffer[..pos].trim().to_string();
                            buffer = buffer[pos + 1..].to_string();
                            
                            if line.starts_with("data: ") {
                                let data = &line[6..];
                                
                                if data == "[DONE]" {
                                    let _ = app.emit("chat-stream-done", ());
                                    return Ok(());
                                }
                                
                                // 解析 JSON
                                match serde_json::from_str::<OpenAIStreamResponse>(data) {
                                    Ok(parsed) => {
                                        // 处理文本内容
                                        if let Some(choice) = parsed.choices.first() {
                                            if let Some(content) = &choice.delta.content {
                                                if !content.is_empty() {
                                                    let _ = app.emit("chat-stream-chunk", 
                                                        serde_json::json!({ "content": content }));
                                                }
                                            }
                                        }
                                        
                                        // 处理 Token 用量统计（通常在最后一个 chunk 中）
                                        if let Some(usage) = parsed.usage {
                                            let _ = app.emit("chat-stream-usage", 
                                                serde_json::json!({ 
                                                    "prompt_tokens": usage.prompt_tokens,
                                                    "completion_tokens": usage.completion_tokens,
                                                    "total_tokens": usage.total_tokens,
                                                }));
                                        }
                                    }
                                    Err(e) => {
                                        eprintln!("解析 SSE 数据失败: {}, data: {}", e, data);
                                    }
                                }
                            }
                        }
                    }
                    Some(Err(e)) => {
                        let error_msg = format!("流读取错误: {}", e);
                        let _ = app.emit("chat-stream-error", &error_msg);
                        return Err(error_msg);
                    }
                    None => {
                        // 流结束
                        let _ = app.emit("chat-stream-done", ());
                        return Ok(());
                    }
                }
            }
        }
    }
}

/// 停止当前生成
#[tauri::command]
pub async fn stop_generation() -> Result<(), String> {
    let cancel_tx = CANCEL_TX.lock().map_err(|e| format!("锁错误: {}", e))?;
    if let Some(tx) = cancel_tx.as_ref() {
        let _ = tx.send(());
    }
    Ok(())
}
