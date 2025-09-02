// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod settings;
mod kanata_manager;

use settings::{SettingsManager, AppSettings, KanataConfig, DeviceSettings};
use kanata_manager::{KanataManager, ProcessInfo, LogEntry};
use std::sync::{Arc, Mutex as StdMutex};
use tokio::sync::Mutex as TokioMutex;
use tauri::{
    Manager, State, WindowEvent,
};

// Tauri commands that we'll implement
#[tauri::command]
async fn get_app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[tauri::command]
async fn show_main_window(window: tauri::Window) {
    let window = window.get_window("main").unwrap();
    window.show().unwrap();
    window.set_focus().unwrap();
}

#[tauri::command]
async fn hide_main_window(window: tauri::Window) {
    let window = window.get_window("main").unwrap();
    window.hide().unwrap();
}

// Settings commands
#[tauri::command]
async fn get_settings(settings_manager: State<'_, StdMutex<SettingsManager>>) -> Result<AppSettings, String> {
    let manager = settings_manager.lock().map_err(|e| e.to_string())?;
    Ok(manager.get_settings().clone())
}

#[tauri::command]
async fn update_settings(
    settings_manager: State<'_, StdMutex<SettingsManager>>,
    new_settings: AppSettings,
) -> Result<(), String> {
    let mut manager = settings_manager.lock().map_err(|e| e.to_string())?;
    manager.update_settings(new_settings).map_err(|e| e.to_string())
}

#[tauri::command]
async fn add_config(
    settings_manager: State<'_, StdMutex<SettingsManager>>,
    config: KanataConfig,
) -> Result<(), String> {
    let mut manager = settings_manager.lock().map_err(|e| e.to_string())?;
    manager.add_config(config).map_err(|e| e.to_string())
}

#[tauri::command]
async fn remove_config(
    settings_manager: State<'_, StdMutex<SettingsManager>>,
    config_name: String,
) -> Result<(), String> {
    let mut manager = settings_manager.lock().map_err(|e| e.to_string())?;
    manager.remove_config(&config_name).map_err(|e| e.to_string())
}

#[tauri::command]
async fn set_default_config(
    settings_manager: State<'_, StdMutex<SettingsManager>>,
    config_name: String,
) -> Result<(), String> {
    let mut manager = settings_manager.lock().map_err(|e| e.to_string())?;
    manager.set_default_config(&config_name).map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_default_config(
    settings_manager: State<'_, StdMutex<SettingsManager>>,
) -> Result<Option<KanataConfig>, String> {
    let manager = settings_manager.lock().map_err(|e| e.to_string())?;
    Ok(manager.get_default_config().cloned())
}

#[tauri::command]
async fn update_device(
    settings_manager: State<'_, StdMutex<SettingsManager>>,
    device: DeviceSettings,
) -> Result<(), String> {
    let mut manager = settings_manager.lock().map_err(|e| e.to_string())?;
    manager.update_device(device).map_err(|e| e.to_string())
}

// Kanata process management commands
#[tauri::command]
async fn start_kanata(
    kanata_manager: State<'_, Arc<TokioMutex<KanataManager>>>,
    config_name: String,
    config_path: String,
    devices: Vec<String>,
    log_level: Option<String>,
) -> Result<String, String> {
    let manager = kanata_manager.lock().await;
    manager.start_instance(
        config_name,
        config_path,
        devices,
        log_level.unwrap_or_else(|| "info".to_string()),
    ).await
}

#[tauri::command]
async fn stop_kanata(
    kanata_manager: State<'_, Arc<TokioMutex<KanataManager>>>,
    instance_id: String,
) -> Result<(), String> {
    let manager = kanata_manager.lock().await;
    manager.stop_instance(&instance_id).await
}

#[tauri::command]
async fn restart_kanata(
    kanata_manager: State<'_, Arc<TokioMutex<KanataManager>>>,
    instance_id: String,
) -> Result<(), String> {
    let manager = kanata_manager.lock().await;
    manager.restart_instance(&instance_id).await
}

#[tauri::command]
async fn get_kanata_instances(
    kanata_manager: State<'_, Arc<TokioMutex<KanataManager>>>,
) -> Result<Vec<ProcessInfo>, String> {
    let manager = kanata_manager.lock().await;
    manager.get_all_instances().await
}

#[tauri::command]
async fn get_kanata_instance(
    kanata_manager: State<'_, Arc<TokioMutex<KanataManager>>>,
    instance_id: String,
) -> Result<Option<ProcessInfo>, String> {
    let manager = kanata_manager.lock().await;
    manager.get_instance(&instance_id).await
}

#[tauri::command]
async fn get_kanata_logs(
    kanata_manager: State<'_, Arc<TokioMutex<KanataManager>>>,
    limit: Option<usize>,
) -> Result<Vec<LogEntry>, String> {
    let manager = kanata_manager.lock().await;
    manager.get_recent_logs(limit.unwrap_or(100)).await
}

#[tauri::command]
async fn start_with_default_config(
    settings_manager: State<'_, StdMutex<SettingsManager>>,
    kanata_manager: State<'_, Arc<TokioMutex<KanataManager>>>,
) -> Result<Option<String>, String> {
    let default_config = {
        let manager = settings_manager.lock().map_err(|e| e.to_string())?;
        manager.get_default_config().cloned()
    };

    if let Some(config) = default_config {
        let kanata_manager = kanata_manager.lock().await;
        let instance_id = kanata_manager.start_instance(
            config.name.clone(),
            config.path,
            vec![], // No specific devices for auto-start
            "info".to_string(),
        ).await?;
        Ok(Some(instance_id))
    } else {
        Ok(None)
    }
}

#[tauri::command]
async fn set_kanata_executable(
    kanata_manager: State<'_, Arc<TokioMutex<KanataManager>>>,
    executable_path: Option<String>,
) -> Result<(), String> {
    let manager = kanata_manager.lock().await;
    let path = executable_path.map(|p| std::path::PathBuf::from(p));
    manager.set_kanata_executable(path).await
}

/*
fn create_system_tray() -> SystemTray {
    // Main menu items
    let show = CustomMenuItem::new("show".to_string(), "Show Kanata Tray");
    // Note: Tauri v1 doesn't support separators in system tray menus
    
    // Kanata control items
    let start_kanata = CustomMenuItem::new("start_kanata".to_string(), "▶️ Start Kanata");
    let stop_kanata = CustomMenuItem::new("stop_kanata".to_string(), "⏸️ Stop Kanata").disabled();
    let restart_kanata = CustomMenuItem::new("restart_kanata".to_string(), "🔄 Restart Kanata").disabled();
    
    // Config submenu
    let config_default = CustomMenuItem::new("config_default".to_string(), "default.kbd");
    let config_gaming = CustomMenuItem::new("config_gaming".to_string(), "gaming.kbd");
    let config_work = CustomMenuItem::new("config_work".to_string(), "work.kbd");
    let config_browse = CustomMenuItem::new("config_browse".to_string(), "Browse...");
    
    let config_menu = SystemTraySubmenu::new(
        "📁 Configs",
        SystemTrayMenu::new()
            .add_item(config_default)
            .add_item(config_gaming)
            .add_item(config_work)
            // .add_native_item(Separator) // Not supported in Tauri v1
            .add_item(config_browse)
    );
    
    // Device submenu
    let device_keyboard1 = CustomMenuItem::new("device_kb1".to_string(), "✓ Keyboard 1");
    let device_keyboard2 = CustomMenuItem::new("device_kb2".to_string(), "Keyboard 2");
    let device_refresh = CustomMenuItem::new("device_refresh".to_string(), "🔄 Refresh");
    
    let device_menu = SystemTraySubmenu::new(
        "🖱️ Devices",
        SystemTrayMenu::new()
            .add_item(device_keyboard1)
            .add_item(device_keyboard2)
            // .add_native_item(Separator) // Not supported in Tauri v1
            .add_item(device_refresh)
    );
    
    // Other menu items
    // let separator2 = MenuEntry::Separator; // Not supported in Tauri v1
    let view_logs = CustomMenuItem::new("view_logs".to_string(), "📋 View Logs");
    let settings = CustomMenuItem::new("settings".to_string(), "⚙️ Settings");
    // let separator3 = MenuEntry::Separator; // Not supported in Tauri v1
    let quit = CustomMenuItem::new("quit".to_string(), "❌ Quit");
    
    let tray_menu = SystemTrayMenu::new()
        .add_item(show)
        // .add_native_item(separator1) // Not supported
        .add_item(start_kanata)
        .add_item(stop_kanata)
        .add_item(restart_kanata)
        // .add_native_item(separator2) // Not supported
        .add_submenu(config_menu)
        .add_submenu(device_menu)
        // .add_native_item(separator2) // Not supported
        .add_item(view_logs)
        .add_item(settings)
        // .add_native_item(separator3) // Not supported
        .add_item(quit);

    SystemTray::new().with_menu(tray_menu)
}

fn handle_system_tray_event(app: &tauri::AppHandle, event: SystemTrayEvent) {
    match event {
        SystemTrayEvent::LeftClick {
            position: _,
            size: _,
            ..
        } => {
            let window = app.get_window("main").unwrap();
            if window.is_visible().unwrap() {
                window.hide().unwrap();
            } else {
                window.show().unwrap();
                window.set_focus().unwrap();
            }
        }
        SystemTrayEvent::MenuItemClick { id, .. } => match id.as_str() {
            "show" => {
                let window = app.get_window("main").unwrap();
                window.show().unwrap();
                window.set_focus().unwrap();
            }
            "start_kanata" => {
                println!("Starting Kanata...");
                // TODO: Implement Kanata start logic
                // For now, just update the tray menu state
                update_tray_menu_state(app, true);
            }
            "stop_kanata" => {
                println!("Stopping Kanata...");
                // TODO: Implement Kanata stop logic
                update_tray_menu_state(app, false);
            }
            "restart_kanata" => {
                println!("Restarting Kanata...");
                // TODO: Implement Kanata restart logic
            }
            "config_default" | "config_gaming" | "config_work" => {
                println!("Switching to config: {}", id);
                // TODO: Implement config switching logic
            }
            "config_browse" => {
                println!("Browse for config file...");
                // TODO: Implement file browser for config selection
            }
            "device_kb1" | "device_kb2" => {
                println!("Toggle device: {}", id);
                // TODO: Implement device toggle logic
            }
            "device_refresh" => {
                println!("Refreshing device list...");
                // TODO: Implement device refresh logic
            }
            "view_logs" => {
                println!("Opening log viewer...");
                let window = app.get_window("main").unwrap();
                window.show().unwrap();
                window.set_focus().unwrap();
                // TODO: Navigate to logs tab
            }
            "settings" => {
                println!("Opening settings...");
                let window = app.get_window("main").unwrap();
                window.show().unwrap();
                window.set_focus().unwrap();
                // TODO: Navigate to settings tab
            }
            "quit" => {
                std::process::exit(0);
            }
            _ => {}
        },
        _ => {}
    }
}

fn update_tray_menu_state(app: &tauri::AppHandle, kanata_running: bool) {
    let tray_handle = app.tray_handle();
    
    if kanata_running {
        // Update menu items when Kanata is running
        let _ = tray_handle.get_item("start_kanata").set_enabled(false);
        let _ = tray_handle.get_item("stop_kanata").set_enabled(true);
        let _ = tray_handle.get_item("restart_kanata").set_enabled(true);
        
        // Update start/stop button text
        let _ = tray_handle.get_item("start_kanata").set_title("▶️ Start Kanata (Running)");
        let _ = tray_handle.get_item("stop_kanata").set_title("⏸️ Stop Kanata");
    } else {
        // Update menu items when Kanata is stopped
        let _ = tray_handle.get_item("start_kanata").set_enabled(true);
        let _ = tray_handle.get_item("stop_kanata").set_enabled(false);
        let _ = tray_handle.get_item("restart_kanata").set_enabled(false);
        
        // Update start/stop button text
        let _ = tray_handle.get_item("start_kanata").set_title("▶️ Start Kanata");
        let _ = tray_handle.get_item("stop_kanata").set_title("⏸️ Stop Kanata (Stopped)");
    }
}
*/

fn main() {
    // Initialize settings manager
    let settings_manager = match SettingsManager::new() {
        Ok(manager) => StdMutex::new(manager),
        Err(e) => {
            eprintln!("Failed to initialize settings manager: {}", e);
            std::process::exit(1);
        }
    };

    // Initialize Kanata manager
    let (kanata_manager, _log_receiver) = KanataManager::new();
    let kanata_manager = Arc::new(TokioMutex::new(kanata_manager));
    
    // TODO: Handle log_receiver to forward logs to frontend via events

    tauri::Builder::default()
        .manage(settings_manager)
        .manage(kanata_manager)
        // .system_tray(create_system_tray())
        // .on_system_tray_event(handle_system_tray_event)
        .on_window_event(|event| match event.event() {
            WindowEvent::CloseRequested { api, .. } => {
                // Prevent the app from exiting and hide the window instead
                event.window().hide().unwrap();
                api.prevent_close();
            }
            _ => {}
        })
        .invoke_handler(tauri::generate_handler![
            get_app_version,
            show_main_window,
            hide_main_window,
            get_settings,
            update_settings,
            add_config,
            remove_config,
            set_default_config,
            get_default_config,
            update_device,
            start_kanata,
            stop_kanata,
            restart_kanata,
            get_kanata_instances,
            get_kanata_instance,
            get_kanata_logs,
            start_with_default_config,
            set_kanata_executable
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}