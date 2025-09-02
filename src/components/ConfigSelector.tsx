import type React from "react";
import { useState } from "react";
import { useKanata } from "../hooks/useKanata";
import { useSettings } from "../hooks/useSettings";
import type { KanataConfig } from "../types/settings";

interface ConfigSelectorProps {
	onClose?: () => void;
}

export const ConfigSelector: React.FC<ConfigSelectorProps> = ({ onClose }) => {
	const { settings, setDefaultConfig, addConfig } = useSettings();
	const { startKanata, stopKanata, runningInstances, loading, error } =
		useKanata();
	const [selectedConfig, setSelectedConfig] = useState<string>("");
	const [showAddConfig, setShowAddConfig] = useState(false);
	const [newConfigName, setNewConfigName] = useState("");
	const [newConfigPath, setNewConfigPath] = useState("");

	if (!settings) {
		return (
			<div className="flex items-center justify-center h-64">
				<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
			</div>
		);
	}

	const handleStartKanata = async () => {
		const config = settings.configs.find((c) => c.name === selectedConfig);
		if (!config) {
			alert("Please select a configuration");
			return;
		}

		try {
			await startKanata(config.name, config.path, [], "info");
			alert(`Started Kanata with ${config.name} configuration`);
		} catch (err) {
			alert(`Failed to start Kanata: ${err}`);
		}
	};

	const handleStopInstance = async (instanceId: string) => {
		try {
			await stopKanata(instanceId);
			alert("Stopped Kanata instance");
		} catch (err) {
			alert(`Failed to stop Kanata: ${err}`);
		}
	};

	const handleSetDefault = async (configName: string) => {
		try {
			await setDefaultConfig(configName);
			alert(`Set ${configName} as default configuration`);
		} catch (err) {
			alert(`Failed to set default config: ${err}`);
		}
	};

	const handleAddConfig = async () => {
		if (!newConfigName.trim() || !newConfigPath.trim()) {
			alert("Please fill in both name and path");
			return;
		}

		const newConfig: KanataConfig = {
			name: newConfigName.trim(),
			path: newConfigPath.trim(),
			is_default: false,
		};

		try {
			await addConfig(newConfig);
			setNewConfigName("");
			setNewConfigPath("");
			setShowAddConfig(false);
			alert("Configuration added successfully");
		} catch (err) {
			alert(`Failed to add config: ${err}`);
		}
	};

	const browseBtnFileDialog = async () => {
		try {
			const { open } = await import("@tauri-apps/api/dialog");
			const selected = await open({
				multiple: false,
				filters: [
					{
						name: "Kanata Config",
						extensions: ["kbd"],
					},
				],
			});

			if (selected && typeof selected === "string") {
				setNewConfigPath(selected);
			}
		} catch (err) {
			console.error("Failed to open file dialog:", err);
		}
	};

	return (
		<div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-lg">
			<div className="flex justify-between items-center mb-6">
				<h2 className="text-2xl font-bold text-gray-800">
					Kanata Configuration
				</h2>
				{onClose && (
					<button
						onClick={onClose}
						className="text-gray-500 hover:text-gray-700 text-xl font-bold"
					>
						×
					</button>
				)}
			</div>

			{error && (
				<div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
					<p className="text-red-800">{error}</p>
				</div>
			)}

			{/* Running Instances */}
			{runningInstances.length > 0 && (
				<div className="mb-6">
					<h3 className="text-lg font-semibold text-gray-700 mb-3">
						Running Instances
					</h3>
					<div className="space-y-2">
						{runningInstances.map((instance) => (
							<div
								key={instance.instance.id}
								className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-md"
							>
								<div>
									<span className="font-medium text-green-800">
										{instance.instance.config_name}
									</span>
									<span className="text-sm text-green-600 ml-2">
										(PID: {instance.instance.pid})
									</span>
								</div>
								<button
									onClick={() => handleStopInstance(instance.instance.id)}
									disabled={loading}
									className="px-3 py-1 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:bg-gray-400"
								>
									Stop
								</button>
							</div>
						))}
					</div>
				</div>
			)}

			{/* Configuration Selection */}
			<div className="mb-6">
				<h3 className="text-lg font-semibold text-gray-700 mb-3">
					Start New Instance
				</h3>
				<div className="flex gap-4 items-end">
					<div className="flex-1">
						<label className="block text-sm font-medium text-gray-700 mb-2">
							Select Configuration
						</label>
						<select
							value={selectedConfig}
							onChange={(e) => setSelectedConfig(e.target.value)}
							className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						>
							<option value="">-- Select a configuration --</option>
							{settings.configs.map((config) => (
								<option key={config.name} value={config.name}>
									{config.name}
									{config.is_default ? " (Default)" : ""}
								</option>
							))}
						</select>
					</div>
					<button
						onClick={handleStartKanata}
						disabled={!selectedConfig || loading}
						className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
					>
						{loading ? "Starting..." : "Start Kanata"}
					</button>
				</div>
			</div>

			{/* Available Configurations */}
			<div className="mb-6">
				<div className="flex justify-between items-center mb-3">
					<h3 className="text-lg font-semibold text-gray-700">
						Available Configurations
					</h3>
					<button
						onClick={() => setShowAddConfig(!showAddConfig)}
						className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
					>
						Add Config
					</button>
				</div>

				{/* Add New Configuration */}
				{showAddConfig && (
					<div className="mb-4 p-4 bg-gray-50 rounded-md">
						<h4 className="font-medium text-gray-700 mb-3">
							Add New Configuration
						</h4>
						<div className="space-y-3">
							<input
								type="text"
								placeholder="Configuration name (e.g., Gaming)"
								value={newConfigName}
								onChange={(e) => setNewConfigName(e.target.value)}
								className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
							/>
							<div className="flex gap-2">
								<input
									type="text"
									placeholder="Path to .kbd file"
									value={newConfigPath}
									onChange={(e) => setNewConfigPath(e.target.value)}
									className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
								/>
								<button
									onClick={browseBtnFileDialog}
									className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
								>
									Browse
								</button>
							</div>
							<div className="flex gap-2">
								<button
									onClick={handleAddConfig}
									disabled={!newConfigName.trim() || !newConfigPath.trim()}
									className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
								>
									Add
								</button>
								<button
									onClick={() => {
										setShowAddConfig(false);
										setNewConfigName("");
										setNewConfigPath("");
									}}
									className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
								>
									Cancel
								</button>
							</div>
						</div>
					</div>
				)}

				{/* Configuration List */}
				<div className="space-y-2">
					{settings.configs.map((config) => (
						<div
							key={config.name}
							className={`flex items-center justify-between p-3 rounded-md border ${
								config.is_default
									? "border-blue-300 bg-blue-50"
									: "border-gray-200 bg-gray-50"
							}`}
						>
							<div className="flex-1">
								<div className="flex items-center gap-3">
									<span className="font-medium text-gray-800">
										{config.name}
									</span>
									{config.is_default && (
										<span className="px-2 py-1 text-xs bg-blue-600 text-white rounded-full">
											Default
										</span>
									)}
								</div>
								<div className="text-sm text-gray-600 mt-1">{config.path}</div>
							</div>
							<div className="flex gap-2">
								{!config.is_default && (
									<button
										onClick={() => handleSetDefault(config.name)}
										className="px-3 py-1 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
									>
										Set Default
									</button>
								)}
								<button
									onClick={() => setSelectedConfig(config.name)}
									className="px-3 py-1 text-sm bg-gray-600 text-white rounded-md hover:bg-gray-700"
								>
									Select
								</button>
							</div>
						</div>
					))}
				</div>
			</div>

			{/* Auto-start Info */}
			<div className="p-4 bg-yellow-50 border border-yellow-200 rounded-md">
				<div className="flex items-center gap-2">
					<span className="text-yellow-800 font-medium">Auto-start:</span>
					<span className="text-yellow-700">
						{settings.auto_start ? "Enabled" : "Disabled"}
					</span>
				</div>
				{settings.auto_start && settings.default_config && (
					<p className="text-sm text-yellow-700 mt-1">
						Will automatically start with "{settings.default_config}"
						configuration
					</p>
				)}
				<p className="text-xs text-yellow-600 mt-2">
					Auto-start settings can be changed in the main Settings panel
				</p>
			</div>
		</div>
	);
};
