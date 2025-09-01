use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::api::path;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KanataConfig {
    pub name: String,
    pub path: String,
    pub is_default: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeviceSettings {
    pub device_id: String,
    pub device_name: String,
    pub enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppSettings {
    pub auto_start: bool,
    pub default_config: Option<String>,
    pub kanata_executable_path: Option<String>,
    pub configs: Vec<KanataConfig>,
    pub devices: Vec<DeviceSettings>,
    pub log_level: String,
    pub start_minimized: bool,
    pub theme: String,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            auto_start: false,
            default_config: None,
            kanata_executable_path: None,
            configs: vec![
                KanataConfig {
                    name: "Default".to_string(),
                    path: "default.kbd".to_string(),
                    is_default: true,
                },
                KanataConfig {
                    name: "Gaming".to_string(),
                    path: "gaming.kbd".to_string(),
                    is_default: false,
                },
                KanataConfig {
                    name: "Work".to_string(),
                    path: "work.kbd".to_string(),
                    is_default: false,
                },
            ],
            devices: Vec::new(),
            log_level: "info".to_string(),
            start_minimized: false,
            theme: "system".to_string(),
        }
    }
}

pub struct SettingsManager {
    settings_path: PathBuf,
    settings: AppSettings,
}

impl SettingsManager {
    pub fn new() -> Result<Self, Box<dyn std::error::Error>> {
        let app_data_dir = path::data_dir()
            .ok_or("Failed to get data directory")?
            .join("kanata-tray");

        // Create app data directory if it doesn't exist
        fs::create_dir_all(&app_data_dir)?;

        let settings_path = app_data_dir.join("settings.json");
        
        let settings = if settings_path.exists() {
            let contents = fs::read_to_string(&settings_path)?;
            serde_json::from_str(&contents).unwrap_or_default()
        } else {
            AppSettings::default()
        };

        Ok(Self {
            settings_path,
            settings,
        })
    }

    pub fn get_settings(&self) -> &AppSettings {
        &self.settings
    }

    pub fn update_settings(&mut self, new_settings: AppSettings) -> Result<(), Box<dyn std::error::Error>> {
        self.settings = new_settings;
        self.save()
    }

    pub fn save(&self) -> Result<(), Box<dyn std::error::Error>> {
        let json = serde_json::to_string_pretty(&self.settings)?;
        fs::write(&self.settings_path, json)?;
        Ok(())
    }

    pub fn add_config(&mut self, config: KanataConfig) -> Result<(), Box<dyn std::error::Error>> {
        // If this is marked as default, unset other defaults
        if config.is_default {
            for existing in &mut self.settings.configs {
                existing.is_default = false;
            }
        }
        
        self.settings.configs.push(config);
        self.save()
    }

    pub fn remove_config(&mut self, config_name: &str) -> Result<(), Box<dyn std::error::Error>> {
        self.settings.configs.retain(|c| c.name != config_name);
        self.save()
    }

    pub fn set_default_config(&mut self, config_name: &str) -> Result<(), Box<dyn std::error::Error>> {
        for config in &mut self.settings.configs {
            config.is_default = config.name == config_name;
        }
        self.settings.default_config = Some(config_name.to_string());
        self.save()
    }

    pub fn get_default_config(&self) -> Option<&KanataConfig> {
        self.settings.configs.iter().find(|c| c.is_default)
    }

    pub fn update_device(&mut self, device: DeviceSettings) -> Result<(), Box<dyn std::error::Error>> {
        if let Some(existing) = self.settings.devices.iter_mut().find(|d| d.device_id == device.device_id) {
            *existing = device;
        } else {
            self.settings.devices.push(device);
        }
        self.save()
    }

    pub fn get_enabled_devices(&self) -> Vec<&DeviceSettings> {
        self.settings.devices.iter().filter(|d| d.enabled).collect()
    }
}