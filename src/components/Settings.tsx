import type React from "react";
import { useState } from "react";
import { useSettings } from "../hooks/useSettings";
import type { KanataConfig } from "../types/settings";

interface SettingsProps {
	onClose: () => void;
}

export const Settings: React.FC<SettingsProps> = ({ onClose }) => {
	const {
		settings,
		loading,
		error,
		updateSettings,
		addConfig,
		removeConfig,
		setDefaultConfig,
	} = useSettings();
	const [newConfigName, setNewConfigName] = useState("");
	const [newConfigPath, setNewConfigPath] = useState("");
	const [showAddConfig, setShowAddConfig] = useState(false);

	if (loading) {
		return (
			<div className="flex items-center justify-center h-64">
				<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
			</div>
		);
	}

	if (error) {
		return (
			<div className="bg-red-50 border border-red-200 rounded-md p-4">
				<div className="text-red-800">Error loading settings: {error}</div>
			</div>
		);
	}

	if (!settings) {
		return <div>No settings available</div>;
	}

	const handleToggleAutoStart = async () => {
		try {
			await updateSettings({
				...settings,
				auto_start: !settings.auto_start,
			});
		} catch (err) {
			console.error("Failed to toggle auto start:", err);
		}
	};

	const handleAddConfig = async () => {
		if (!newConfigName.trim() || !newConfigPath.trim()) {
			return;
		}

		const newConfig: KanataConfig = {
			name: newConfigName.trim(),
			path: newConfigPath.trim(),
			is_default: settings.configs.length === 0, // First config becomes default
		};

		try {
			await addConfig(newConfig);
			setNewConfigName("");
			setNewConfigPath("");
			setShowAddConfig(false);
		} catch (err) {
			console.error("Failed to add config:", err);
		}
	};

	const handleSetDefault = async (configName: string) => {
		try {
			await setDefaultConfig(configName);
		} catch (err) {
			console.error("Failed to set default config:", err);
		}
	};

	const handleRemoveConfig = async (configName: string) => {
		if (settings.configs.length <= 1) {
			alert("Cannot remove the last configuration");
			return;
		}

		if (confirm(`Are you sure you want to remove "${configName}"?`)) {
			try {
				await removeConfig(configName);
			} catch (err) {
				console.error("Failed to remove config:", err);
			}
		}
	};

	return (
		<div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
			<div className="flex justify-between items-center mb-6">
				<h2 className="text-2xl font-bold text-gray-800">Settings</h2>
				<button
					onClick={onClose}
					className="text-gray-500 hover:text-gray-700 text-xl font-bold"
				>
					×
				</button>
			</div>

			{/* General Settings */}
			<div className="mb-8">
				<h3 className="text-lg font-semibold text-gray-700 mb-4">General</h3>
				<div className="space-y-4">
					<label className="flex items-center space-x-3">
						<input
							type="checkbox"
							checked={settings.auto_start}
							onChange={handleToggleAutoStart}
							className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
						/>
						<span className="text-gray-700">
							Auto-start with default configuration
						</span>
					</label>

					<div className="flex items-center space-x-4">
						<label className="text-gray-700 min-w-[100px]">Log Level:</label>
						<select
							value={settings.log_level}
							onChange={(e) =>
								updateSettings({ ...settings, log_level: e.target.value })
							}
							className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						>
							<option value="debug">Debug</option>
							<option value="info">Info</option>
							<option value="warn">Warning</option>
							<option value="error">Error</option>
						</select>
					</div>

					<div className="flex items-center space-x-4">
						<label className="text-gray-700 min-w-[100px]">Theme:</label>
						<select
							value={settings.theme}
							onChange={(e) =>
								updateSettings({ ...settings, theme: e.target.value })
							}
							className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						>
							<option value="system">System</option>
							<option value="light">Light</option>
							<option value="dark">Dark</option>
						</select>
					</div>
				</div>
			</div>

			{/* Configuration Files */}
			<div className="mb-8">
				<div className="flex justify-between items-center mb-4">
					<h3 className="text-lg font-semibold text-gray-700">
						Configuration Files
					</h3>
					<button
						onClick={() => setShowAddConfig(!showAddConfig)}
						className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
					>
						Add Config
					</button>
				</div>

				{showAddConfig && (
					<div className="mb-4 p-4 bg-gray-50 rounded-md">
						<div className="space-y-3">
							<input
								type="text"
								placeholder="Configuration name"
								value={newConfigName}
								onChange={(e) => setNewConfigName(e.target.value)}
								className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
							/>
							<input
								type="text"
								placeholder="Configuration file path (.kbd)"
								value={newConfigPath}
								onChange={(e) => setNewConfigPath(e.target.value)}
								className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
							/>
							<div className="flex space-x-2">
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
								<div className="flex items-center space-x-3">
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
							<div className="flex space-x-2">
								{!config.is_default && (
									<button
										onClick={() => handleSetDefault(config.name)}
										className="px-3 py-1 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
									>
										Set Default
									</button>
								)}
								<button
									onClick={() => handleRemoveConfig(config.name)}
									disabled={settings.configs.length <= 1}
									className="px-3 py-1 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
								>
									Remove
								</button>
							</div>
						</div>
					))}
				</div>
			</div>

			{/* Kanata Executable Path */}
			<div className="mb-6">
				<h3 className="text-lg font-semibold text-gray-700 mb-4">
					Kanata Executable
				</h3>
				<input
					type="text"
					placeholder="Path to kanata executable (leave empty to use system PATH)"
					value={settings.kanata_executable_path || ""}
					onChange={(e) =>
						updateSettings({
							...settings,
							kanata_executable_path: e.target.value || null,
						})
					}
					className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
				/>
				<p className="text-sm text-gray-600 mt-2">
					If not specified, the system will look for 'kanata' in your PATH.
				</p>
			</div>
		</div>
	);
};
