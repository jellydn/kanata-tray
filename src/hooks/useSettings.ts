import { useState, useEffect, useCallback } from 'react';
import { AppSettings, KanataConfig, DeviceSettings } from '../types/settings';
import { settingsApi } from '../api/settings';

export const useSettings = () => {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load settings on mount
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const currentSettings = await settingsApi.getSettings();
      setSettings(currentSettings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, []);

  const updateSettings = useCallback(async (newSettings: AppSettings) => {
    try {
      setError(null);
      await settingsApi.updateSettings(newSettings);
      setSettings(newSettings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update settings');
      throw err;
    }
  }, []);

  const addConfig = useCallback(async (config: KanataConfig) => {
    try {
      setError(null);
      await settingsApi.addConfig(config);
      await loadSettings(); // Reload to get updated state
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add config');
      throw err;
    }
  }, [loadSettings]);

  const removeConfig = useCallback(async (configName: string) => {
    try {
      setError(null);
      await settingsApi.removeConfig(configName);
      await loadSettings(); // Reload to get updated state
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove config');
      throw err;
    }
  }, [loadSettings]);

  const setDefaultConfig = useCallback(async (configName: string) => {
    try {
      setError(null);
      await settingsApi.setDefaultConfig(configName);
      await loadSettings(); // Reload to get updated state
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set default config');
      throw err;
    }
  }, [loadSettings]);

  const updateDevice = useCallback(async (device: DeviceSettings) => {
    try {
      setError(null);
      await settingsApi.updateDevice(device);
      await loadSettings(); // Reload to get updated state
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update device');
      throw err;
    }
  }, [loadSettings]);

  const toggleAutoStart = useCallback(async () => {
    if (!settings) return;
    
    const newSettings = {
      ...settings,
      auto_start: !settings.auto_start,
    };
    await updateSettings(newSettings);
  }, [settings, updateSettings]);

  return {
    settings,
    loading,
    error,
    loadSettings,
    updateSettings,
    addConfig,
    removeConfig,
    setDefaultConfig,
    updateDevice,
    toggleAutoStart,
  };
};