use tauri::{
    App, AppHandle, Emitter, Manager, 
    tray::{TrayIconBuilder, TrayIconEvent, MouseButton, TrayIcon}
};
use tauri_plugin_global_shortcut::{Shortcut, Code, Modifiers, GlobalShortcutExt};
use tauri_plugin_autostart::ManagerExt;
use tauri_plugin_clipboard_manager::ClipboardExt;

/// 切换 chat-window 的显示/隐藏状态
pub fn toggle_chat_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("chat-window") {
        match window.is_visible() {
            Ok(true) => {
                let _ = window.hide();
            }
            Ok(false) => {
                // 获取悬浮球位置，将聊天窗口显示在悬浮球附近
                if let Some(ball_window) = app.get_webview_window("floating-ball") {
                    if let (Ok(position), Ok(size)) = (ball_window.outer_position(), ball_window.outer_size()) {
                        let chat_x = position.x - 420 + size.width as i32;
                        let chat_y = (position.y - 200).max(0);
                        let _ = window.set_position(tauri::Position::Physical(tauri::PhysicalPosition {
                            x: chat_x.max(0),
                            y: chat_y,
                        }));
                    }
                }
                let _ = window.show();
                let _ = window.set_focus();
            }
            Err(e) => {
                eprintln!("Failed to check window visibility: {}", e);
            }
        }
    }
}

/// 显示 chat-window
fn show_chat_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("chat-window") {
        let _ = window.show();
        let _ = window.set_focus();
    }
}

/// 读取剪贴板并显示窗口（用于全局快捷键）
pub fn send_clipboard_and_show(app: &AppHandle) -> Result<(), String> {
    // 读取剪贴板文本
    let content = app
        .clipboard()
        .read_text()
        .map_err(|e| format!("Failed to read clipboard: {}", e))?;
    
    // 显示聊天窗口
    show_chat_window(app);
    
    // 发送事件到前端
    app.emit("clipboard-send", content)
        .map_err(|e| format!("Failed to emit clipboard event: {}", e))?;
    
    Ok(())
}

/// 设置全局快捷键
pub fn setup_global_shortcuts(app: &App) -> Result<(), Box<dyn std::error::Error>> {
    let app_handle = app.handle();
    
    // 注册 Alt+Space 切换聊天窗口
    let shortcut_alt_space = Shortcut::new(Some(Modifiers::ALT), Code::Space);
    
    app_handle.global_shortcut().on_shortcut(shortcut_alt_space, move |app, _shortcut, _event| {
        toggle_chat_window(app);
    })?;
    
    // 注册 Alt+Q 发送剪贴板内容到聊天
    let shortcut_alt_q = Shortcut::new(Some(Modifiers::ALT), Code::KeyQ);
    
    app_handle.global_shortcut().on_shortcut(shortcut_alt_q, move |app, _shortcut, _event| {
        let _ = send_clipboard_and_show(app);
    })?;
    
    Ok(())
}

/// 设置系统托盘
pub fn setup_tray(app: &App) -> Result<(), Box<dyn std::error::Error>> {
    let _app_handle = app.handle();
    
    // 创建托盘菜单
    let menu = tauri::menu::Menu::new(app)?;
    
    // 显示/隐藏菜单项
    let toggle_item = tauri::menu::MenuItem::with_id(
        app,
        "toggle",
        "显示/隐藏对话窗口",
        true,
        None::<&str>,
    )?;
    
    // 新建对话菜单项
    let new_chat_item = tauri::menu::MenuItem::with_id(
        app,
        "new_chat",
        "新建对话",
        true,
        None::<&str>,
    )?;
    
    // 分隔线
    let separator = tauri::menu::PredefinedMenuItem::separator(app)?;
    
    // 退出菜单项
    let quit_item = tauri::menu::MenuItem::with_id(
        app,
        "quit",
        "退出应用",
        true,
        None::<&str>,
    )?;
    
    menu.append(&toggle_item)?;
    menu.append(&new_chat_item)?;
    menu.append(&separator)?;
    menu.append(&quit_item)?;
    
    // 创建托盘图标
    let _tray = TrayIconBuilder::with_id("main-tray")
        .icon(app.default_window_icon().unwrap().clone())
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(move |app, event| {
            match event.id.as_ref() {
                "toggle" => {
                    toggle_chat_window(app);
                }
                "new_chat" => {
                    show_chat_window(app);
                    // 发送新建对话事件到前端
                    let _ = app.emit("new-chat", ());
                }
                "quit" => {
                    app.exit(0);
                }
                _ => {}
            }
        })
        .on_tray_icon_event(|tray: &TrayIcon, event| {
            if let TrayIconEvent::DoubleClick { button: MouseButton::Left, .. } = event {
                let app = tray.app_handle();
                show_chat_window(app);
            }
        })
        .build(app)?;
    
    Ok(())
}

/// 获取开机自启状态
#[tauri::command]
pub fn get_autostart_status(app: AppHandle) -> Result<bool, String> {
    app.autolaunch()
        .is_enabled()
        .map_err(|e| format!("Failed to get autostart status: {}", e))
}

/// 设置开机自启状态
#[tauri::command]
pub fn set_autostart(app: AppHandle, enabled: bool) -> Result<(), String> {
    let autolaunch = app.autolaunch();
    
    if enabled {
        autolaunch
            .enable()
            .map_err(|e| format!("Failed to enable autostart: {}", e))
    } else {
        autolaunch
            .disable()
            .map_err(|e| format!("Failed to disable autostart: {}", e))
    }
}

/// 读取剪贴板并发送到聊天（Tauri command）
#[tauri::command]
pub fn send_clipboard_to_chat(app: AppHandle) -> Result<(), String> {
    send_clipboard_and_show(&app)
}
