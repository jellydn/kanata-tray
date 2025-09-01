export interface KanataConfig {
  name: string;
  path: string;
  is_default: boolean;
}

export interface DeviceSettings {
  device_id: string;
  device_name: string;
  enabled: boolean;
}

export interface AppSettings {
  auto_start: boolean;
  default_config: string | null;
  kanata_executable_path: string | null;
  configs: KanataConfig[];
  devices: DeviceSettings[];
  log_level: string;
  start_minimized: boolean;
  theme: string;
}