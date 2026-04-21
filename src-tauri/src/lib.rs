#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod ai;
mod system;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            ai::chat_completion,
            ai::stop_generation,
            system::get_autostart_status,
            system::set_autostart,
            system::send_clipboard_to_chat,
        ])
        .setup(|app| {
            // 获取窗口并设置透明背景（仅适用于悬浮球窗口）
            if let Some(window) = app.get_webview_window("floating-ball") {
                #[cfg(target_os = "windows")]
                {
                    let _ = window.set_shadow(false);
                }
            }
            
            // 初始化系统托盘
            system::setup_tray(app)?;
            
            // 注册全局快捷键
            system::setup_global_shortcuts(app)?;
            
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
