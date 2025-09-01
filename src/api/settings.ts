import { invoke } from '@tauri-apps/api/tauri';
import { AppSettings, KanataConfig, DeviceSettings } from '../types/settings';

export const settingsApi = {
  // Get current settings
  async getSettings(): Promise<AppSettings> {
    return await invoke('get_settings');
  },

  // Update all settings
  async updateSettings(settings: AppSettings): Promise<void> {
    return await invoke('update_settings', { newSettings: settings });
  },

  // Config management
  async addConfig(config: KanataConfig): Promise<void> {
    return await invoke('add_config', { config });
  },

  async removeConfig(configName: string): Promise<void> {
    return await invoke('remove_config', { configName });
  },

  async setDefaultConfig(configName: string): Promise<void> {
    return await invoke('set_default_config', { configName });
  },

  async getDefaultConfig(): Promise<KanataConfig | null> {
    return await invoke('get_default_config');
  },

  // Device management
  async updateDevice(device: DeviceSettings): Promise<void> {
    return await invoke('update_device', { device });
  },
};