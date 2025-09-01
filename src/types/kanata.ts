export type KanataStatus =
	| "Stopped"
	| "Starting"
	| "Running"
	| "Stopping"
	| "Failed";

export interface KanataInstance {
	id: string;
	config_path: string;
	config_name: string;
	status: KanataStatus;
	pid?: number;
	start_time?: string; // ISO timestamp
	devices: string[];
	log_level: string;
}

export interface LogEntry {
	timestamp: string; // ISO timestamp
	level: string;
	message: string;
	instance_id: string;
}

export interface ProcessInfo {
	instance: KanataInstance;
	recent_logs: LogEntry[];
	is_healthy: boolean;
	uptime?: number; // Duration in milliseconds
}
