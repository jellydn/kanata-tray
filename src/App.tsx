import React, { useState } from "react";
import { invoke } from "@tauri-apps/api/tauri";
import "./App.css";

function App() {
  const [version, setVersion] = useState<string>("");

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
        <button onClick={getVersion}>
          Get App Version
        </button>
        {version && <p>Version: {version}</p>}
      </div>

      <div className="row">
        <button onClick={hideWindow}>
          Hide to Tray
        </button>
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
            <p>Automatically start Kanata with your preferred config on app launch</p>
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
    </div>
  );
}

export default App;