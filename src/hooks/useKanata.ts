import { useCallback, useEffect, useState } from "react";
import { kanataApi } from "../api/kanata";
import type { LogEntry, ProcessInfo } from "../types/kanata";

export const useKanata = () => {
	const [instances, setInstances] = useState<ProcessInfo[]>([]);
	const [logs, setLogs] = useState<LogEntry[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	// Load all instances
	const loadInstances = useCallback(async () => {
		try {
			setError(null);
			const instancesData = await kanataApi.getKanataInstances();
			setInstances(instancesData);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to load instances");
		}
	}, []);

	// Load recent logs
	const loadLogs = useCallback(async (limit: number = 100) => {
		try {
			setError(null);
			const logsData = await kanataApi.getKanataLogs(limit);
			setLogs(logsData);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to load logs");
		}
	}, []);

	// Start Kanata instance
	const startKanata = useCallback(
		async (
			configName: string,
			configPath: string,
			devices: string[] = [],
			logLevel: string = "info",
		) => {
			try {
				setLoading(true);
				setError(null);
				const instanceId = await kanataApi.startKanata(
					configName,
					configPath,
					devices,
					logLevel,
				);
				await loadInstances(); // Refresh instances
				return instanceId;
			} catch (err) {
				setError(err instanceof Error ? err.message : "Failed to start Kanata");
				throw err;
			} finally {
				setLoading(false);
			}
		},
		[loadInstances],
	);

	// Stop Kanata instance
	const stopKanata = useCallback(
		async (instanceId: string) => {
			try {
				setLoading(true);
				setError(null);
				await kanataApi.stopKanata(instanceId);
				await loadInstances(); // Refresh instances
			} catch (err) {
				setError(err instanceof Error ? err.message : "Failed to stop Kanata");
				throw err;
			} finally {
				setLoading(false);
			}
		},
		[loadInstances],
	);

	// Restart Kanata instance
	const restartKanata = useCallback(
		async (instanceId: string) => {
			try {
				setLoading(true);
				setError(null);
				await kanataApi.restartKanata(instanceId);
				await loadInstances(); // Refresh instances
			} catch (err) {
				setError(
					err instanceof Error ? err.message : "Failed to restart Kanata",
				);
				throw err;
			} finally {
				setLoading(false);
			}
		},
		[loadInstances],
	);

	// Start with default config
	const startWithDefaultConfig = useCallback(async () => {
		try {
			setLoading(true);
			setError(null);
			const instanceId = await kanataApi.startWithDefaultConfig();
			if (instanceId) {
				await loadInstances(); // Refresh instances
			}
			return instanceId;
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "Failed to start with default config",
			);
			throw err;
		} finally {
			setLoading(false);
		}
	}, [loadInstances]);

	// Set Kanata executable
	const setKanataExecutable = useCallback(
		async (executablePath: string | null) => {
			try {
				setError(null);
				await kanataApi.setKanataExecutable(executablePath);
			} catch (err) {
				setError(
					err instanceof Error
						? err.message
						: "Failed to set Kanata executable",
				);
				throw err;
			}
		},
		[],
	);

	// Get running instances
	const runningInstances = instances.filter(
		(p) => p.instance.status === "Running",
	);
	const stoppedInstances = instances.filter(
		(p) => p.instance.status === "Stopped",
	);
	const hasRunningInstances = runningInstances.length > 0;

	// Get instance by ID
	const getInstance = useCallback(
		(instanceId: string) => {
			return instances.find((p) => p.instance.id === instanceId);
		},
		[instances],
	);

	// Periodic refresh (optional)
	const startPolling = useCallback(
		(intervalMs: number = 5000) => {
			const interval = setInterval(() => {
				loadInstances();
			}, intervalMs);

			return () => clearInterval(interval);
		},
		[loadInstances],
	);

	// Load initial data on mount
	useEffect(() => {
		loadInstances();
		loadLogs();
	}, [loadInstances, loadLogs]);

	return {
		// State
		instances,
		logs,
		loading,
		error,
		runningInstances,
		stoppedInstances,
		hasRunningInstances,

		// Actions
		loadInstances,
		loadLogs,
		startKanata,
		stopKanata,
		restartKanata,
		startWithDefaultConfig,
		setKanataExecutable,
		getInstance,
		startPolling,
	};
};
