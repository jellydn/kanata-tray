import { invoke } from "@tauri-apps/api/tauri";
import type { LogEntry, ProcessInfo } from "../types/kanata";

export const kanataApi = {
	// Process management
	async startKanata(
		configName: string,
		configPath: string,
		devices: string[] = [],
		logLevel: string = "info",
	): Promise<string> {
		return await invoke("start_kanata", {
			configName,
			configPath,
			devices,
			logLevel,
		});
	},

	async stopKanata(instanceId: string): Promise<void> {
		return await invoke("stop_kanata", { instanceId });
	},

	async restartKanata(instanceId: string): Promise<void> {
		return await invoke("restart_kanata", { instanceId });
	},

	// Instance management
	async getKanataInstances(): Promise<ProcessInfo[]> {
		return await invoke("get_kanata_instances");
	},

	async getKanataInstance(instanceId: string): Promise<ProcessInfo | null> {
		return await invoke("get_kanata_instance", { instanceId });
	},

	// Logging
	async getKanataLogs(limit: number = 100): Promise<LogEntry[]> {
		return await invoke("get_kanata_logs", { limit });
	},

	// Auto-start
	async startWithDefaultConfig(): Promise<string | null> {
		return await invoke("start_with_default_config");
	},

	// Configuration
	async setKanataExecutable(executablePath: string | null): Promise<void> {
		return await invoke("set_kanata_executable", { executablePath });
	},
};
