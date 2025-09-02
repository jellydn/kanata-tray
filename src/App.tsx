import { invoke } from "@tauri-apps/api/tauri";
import { useState } from "react";
import "./App.css";
import { ConfigSelector } from "./components/ConfigSelector";
import { Settings } from "./components/Settings";
import { useKanata } from "./hooks/useKanata";
import { useSettings } from "./hooks/useSettings";

function App() {
	const [version, setVersion] = useState<string>("");
	const [showSettings, setShowSettings] = useState(false);
	const [showConfigSelector, setShowConfigSelector] = useState(false);
	const { settings } = useSettings();
	const { hasRunningInstances } = useKanata();

	const getVersion = async () => {
		try {
			const appVersion = await invoke<string>("get_app_version");
			setVersion(appVersion);
		} catch (error) {
			console.error("Error getting version:", error);
		}
	};

	const hideWindow = async () => {
		try {
			await invoke("hide_main_window");
		} catch (error) {
			console.error("Error hiding window:", error);
		}
	};

	return (
		<div className="container">
			<h1>Kanata Tray</h1>

			<div className="row">
				<button onClick={getVersion}>Get App Version</button>
				{version && <p>Version: {version}</p>}
			</div>

			<div className="row">
				<button onClick={hideWindow}>Hide to Tray</button>
				<button onClick={() => setShowConfigSelector(true)}>
					Manage Kanata
				</button>
				<button onClick={() => setShowSettings(true)}>Settings</button>
			</div>

			<div className="row">
				<p>
					Welcome to Kanata Tray! This app will help you manage your Kanata
					keyboard remapping configurations.
				</p>
			</div>

			<div className="row">
				<div className="feature-grid">
					<div className="feature-card">
						<h3>📁 Config Selection</h3>
						<p>Select and switch between different Kanata configurations</p>
					</div>

					<div className="feature-card">
						<h3>⚡ Auto-Start</h3>
						<p>
							Automatically start Kanata with your preferred config on app
							launch
						</p>
					</div>

					<div className="feature-card">
						<h3>🖱️ Device Management</h3>
						<p>Attach Kanata to specific input devices</p>
					</div>

					<div className="feature-card">
						<h3>📋 Log Viewer</h3>
						<p>View real-time logs from Kanata processes</p>
					</div>
				</div>
			</div>

			{showSettings && (
				<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
					<Settings onClose={() => setShowSettings(false)} />
				</div>
			)}

			{showConfigSelector && (
				<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
					<ConfigSelector onClose={() => setShowConfigSelector(false)} />
				</div>
			)}

			{settings && (
				<div className="row">
					<div className="status-bar">
						<p>
							Auto-start: {settings.auto_start ? "✅ Enabled" : "❌ Disabled"}
							{settings.default_config && (
								<span> | Default config: {settings.default_config}</span>
							)}
							<span>
								{" "}
								| Kanata: {hasRunningInstances ? "🟢 Running" : "⚪ Stopped"}
							</span>
						</p>
					</div>
				</div>
			)}
		</div>
	);
}

export default App;
