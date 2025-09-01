use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;
use std::process::{Child, Stdio};
use std::sync::{Arc, Mutex};
use std::time::{Duration, SystemTime};
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command as TokioCommand;
use tokio::sync::mpsc;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum KanataStatus {
    Stopped,
    Starting,
    Running,
    Stopping,
    Failed,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KanataInstance {
    pub id: String,
    pub config_path: String,
    pub config_name: String,
    pub status: KanataStatus,
    pub pid: Option<u32>,
    pub start_time: Option<SystemTime>,
    pub devices: Vec<String>,
    pub log_level: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LogEntry {
    pub timestamp: SystemTime,
    pub level: String,
    pub message: String,
    pub instance_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProcessInfo {
    pub instance: KanataInstance,
    pub recent_logs: Vec<LogEntry>,
    pub is_healthy: bool,
    pub uptime: Option<Duration>,
}

pub struct KanataManager {
    instances: Arc<Mutex<HashMap<String, KanataInstance>>>,
    processes: Arc<Mutex<HashMap<String, Child>>>,
    logs: Arc<Mutex<Vec<LogEntry>>>,
    log_sender: mpsc::UnboundedSender<LogEntry>,
    kanata_executable: Arc<Mutex<Option<PathBuf>>>,
    max_logs: usize,
}

impl KanataManager {
    pub fn new() -> (Self, mpsc::UnboundedReceiver<LogEntry>) {
        let (log_sender, log_receiver) = mpsc::unbounded_channel();
        
        (
            Self {
                instances: Arc::new(Mutex::new(HashMap::new())),
                processes: Arc::new(Mutex::new(HashMap::new())),
                logs: Arc::new(Mutex::new(Vec::new())),
                log_sender,
                kanata_executable: Arc::new(Mutex::new(None)),
                max_logs: 1000, // Keep last 1000 log entries
            },
            log_receiver,
        )
    }

    pub fn set_kanata_executable(&self, path: Option<PathBuf>) -> Result<(), String> {
        let mut executable = self.kanata_executable.lock().map_err(|e| e.to_string())?;
        *executable = path;
        Ok(())
    }

    pub fn get_kanata_executable(&self) -> Result<String, String> {
        let executable = self.kanata_executable.lock().map_err(|e| e.to_string())?;
        Ok(executable
            .as_ref()
            .and_then(|p| p.to_str())
            .unwrap_or("kanata")
            .to_string())
    }

    pub async fn start_instance(
        &self,
        config_name: String,
        config_path: String,
        devices: Vec<String>,
        log_level: String,
    ) -> Result<String, String> {
        let instance_id = format!("kanata_{}", uuid::Uuid::new_v4().simple());
        
        // Validate config file exists
        if !std::path::Path::new(&config_path).exists() {
            return Err(format!("Config file not found: {}", config_path));
        }

        // Create instance
        let instance = KanataInstance {
            id: instance_id.clone(),
            config_path: config_path.clone(),
            config_name,
            status: KanataStatus::Starting,
            pid: None,
            start_time: None,
            devices: devices.clone(),
            log_level: log_level.clone(),
        };

        // Store instance
        {
            let mut instances = self.instances.lock().map_err(|e| e.to_string())?;
            instances.insert(instance_id.clone(), instance.clone());
        }

        // Build command
        let executable = self.get_kanata_executable()?;
        let mut cmd = TokioCommand::new(&executable);
        
        cmd.arg("--cfg").arg(&config_path);
        cmd.arg("--log-level").arg(&log_level);
        
        // Add device arguments
        for device in &devices {
            cmd.arg("--device").arg(device);
        }

        // Configure stdio
        cmd.stdout(Stdio::piped());
        cmd.stderr(Stdio::piped());
        cmd.stdin(Stdio::null());

        // Start process
        let mut child = cmd.spawn().map_err(|e| {
            self.update_instance_status(&instance_id, KanataStatus::Failed);
            format!("Failed to start Kanata: {}", e)
        })?;

        let pid = child.id().unwrap_or(0);

        // Update instance with PID and start time
        {
            let mut instances = self.instances.lock().map_err(|e| e.to_string())?;
            if let Some(instance) = instances.get_mut(&instance_id) {
                instance.pid = Some(pid);
                instance.start_time = Some(SystemTime::now());
                instance.status = KanataStatus::Running;
            }
        }

        // Log the start
        self.add_log(LogEntry {
            timestamp: SystemTime::now(),
            level: "INFO".to_string(),
            message: format!("Started Kanata instance {} with config {} (PID: {})", 
                           instance_id, config_path, pid),
            instance_id: instance_id.clone(),
        });

        // Spawn log monitoring tasks
        let log_sender_stdout = self.log_sender.clone();
        let log_sender_stderr = self.log_sender.clone();
        let instance_id_stdout = instance_id.clone();
        let instance_id_stderr = instance_id.clone();
        
        if let Some(stdout) = child.stdout.take() {
            tokio::spawn(async move {
                let reader = BufReader::new(stdout);
                let mut lines = reader.lines();
                
                while let Ok(Some(line)) = lines.next_line().await {
                    let log_entry = LogEntry {
                        timestamp: SystemTime::now(),
                        level: extract_log_level(&line),
                        message: line,
                        instance_id: instance_id_stdout.clone(),
                    };
                    
                    let _ = log_sender_stdout.send(log_entry);
                }
            });
        }

        if let Some(stderr) = child.stderr.take() {
            tokio::spawn(async move {
                let reader = BufReader::new(stderr);
                let mut lines = reader.lines();
                
                while let Ok(Some(line)) = lines.next_line().await {
                    let log_entry = LogEntry {
                        timestamp: SystemTime::now(),
                        level: "ERROR".to_string(),
                        message: line,
                        instance_id: instance_id_stderr.clone(),
                    };
                    
                    let _ = log_sender_stderr.send(log_entry);
                }
            });
        }

        // Store process handle (convert to std::process::Child for storage)
        // Note: This is a simplified approach - in production you'd want proper async process management
        
        Ok(instance_id)
    }

    pub async fn stop_instance(&self, instance_id: &str) -> Result<(), String> {
        self.update_instance_status(instance_id, KanataStatus::Stopping);

        // Find and terminate process
        let pid = {
            let instances = self.instances.lock().map_err(|e| e.to_string())?;
            instances.get(instance_id)
                .and_then(|i| i.pid)
                .ok_or("Instance not found or not running")?
        };

        // Kill the process (platform-specific)
        #[cfg(unix)]
        {
            use std::process::Command as StdCommand;
            let output = StdCommand::new("kill")
                .arg(pid.to_string())
                .output()
                .map_err(|e| format!("Failed to kill process: {}", e))?;
                
            if !output.status.success() {
                // Try force kill
                let _ = StdCommand::new("kill")
                    .arg("-9")
                    .arg(pid.to_string())
                    .output();
            }
        }

        #[cfg(windows)]
        {
            use std::process::Command as StdCommand;
            let _ = StdCommand::new("taskkill")
                .args(&["/PID", &pid.to_string(), "/F"])
                .output();
        }

        self.update_instance_status(instance_id, KanataStatus::Stopped);

        self.add_log(LogEntry {
            timestamp: SystemTime::now(),
            level: "INFO".to_string(),
            message: format!("Stopped Kanata instance {} (PID: {})", instance_id, pid),
            instance_id: instance_id.to_string(),
        });

        Ok(())
    }

    pub async fn restart_instance(&self, instance_id: &str) -> Result<(), String> {
        let (config_name, config_path, devices, log_level) = {
            let instances = self.instances.lock().map_err(|e| e.to_string())?;
            let instance = instances.get(instance_id)
                .ok_or("Instance not found")?;
            
            (instance.config_name.clone(), instance.config_path.clone(), 
             instance.devices.clone(), instance.log_level.clone())
        };

        // Stop current instance
        if let Err(e) = self.stop_instance(instance_id).await {
            // Log the error but continue with restart
            self.add_log(LogEntry {
                timestamp: SystemTime::now(),
                level: "WARN".to_string(),
                message: format!("Error stopping instance during restart: {}", e),
                instance_id: instance_id.to_string(),
            });
        }

        // Wait a moment for cleanup
        tokio::time::sleep(Duration::from_millis(500)).await;

        // Start new instance with same parameters
        self.start_instance(config_name, config_path, devices, log_level).await?;

        Ok(())
    }

    pub fn get_all_instances(&self) -> Result<Vec<ProcessInfo>, String> {
        let instances = self.instances.lock().map_err(|e| e.to_string())?;
        let logs = self.logs.lock().map_err(|e| e.to_string())?;

        let mut process_infos = Vec::new();

        for instance in instances.values() {
            let recent_logs: Vec<LogEntry> = logs
                .iter()
                .filter(|log| log.instance_id == instance.id)
                .rev()
                .take(50)
                .cloned()
                .collect();

            let uptime = instance.start_time
                .and_then(|start| SystemTime::now().duration_since(start).ok());

            let is_healthy = matches!(instance.status, KanataStatus::Running) && 
                            self.is_process_alive(instance.pid);

            process_infos.push(ProcessInfo {
                instance: instance.clone(),
                recent_logs,
                is_healthy,
                uptime,
            });
        }

        Ok(process_infos)
    }

    pub fn get_instance(&self, instance_id: &str) -> Result<Option<ProcessInfo>, String> {
        let instances = self.instances.lock().map_err(|e| e.to_string())?;
        let logs = self.logs.lock().map_err(|e| e.to_string())?;

        if let Some(instance) = instances.get(instance_id) {
            let recent_logs: Vec<LogEntry> = logs
                .iter()
                .filter(|log| log.instance_id == instance_id)
                .rev()
                .take(100)
                .cloned()
                .collect();

            let uptime = instance.start_time
                .and_then(|start| SystemTime::now().duration_since(start).ok());

            let is_healthy = matches!(instance.status, KanataStatus::Running) && 
                            self.is_process_alive(instance.pid);

            Ok(Some(ProcessInfo {
                instance: instance.clone(),
                recent_logs,
                is_healthy,
                uptime,
            }))
        } else {
            Ok(None)
        }
    }

    pub fn get_recent_logs(&self, limit: usize) -> Result<Vec<LogEntry>, String> {
        let logs = self.logs.lock().map_err(|e| e.to_string())?;
        Ok(logs.iter().rev().take(limit).cloned().collect())
    }

    fn update_instance_status(&self, instance_id: &str, status: KanataStatus) {
        if let Ok(mut instances) = self.instances.lock() {
            if let Some(instance) = instances.get_mut(instance_id) {
                instance.status = status;
            }
        }
    }

    fn add_log(&self, log_entry: LogEntry) {
        let _ = self.log_sender.send(log_entry.clone());
        
        if let Ok(mut logs) = self.logs.lock() {
            logs.push(log_entry);
            
            // Keep only recent logs
            let logs_len = logs.len();
            if logs_len > self.max_logs {
                logs.drain(0..logs_len - self.max_logs);
            }
        }
    }

    fn is_process_alive(&self, pid: Option<u32>) -> bool {
        if let Some(pid) = pid {
            #[cfg(unix)]
            {
                use std::process::Command;
                let output = Command::new("ps")
                    .args(&["-p", &pid.to_string()])
                    .output();
                    
                matches!(output, Ok(output) if output.status.success())
            }

            #[cfg(windows)]
            {
                use std::process::Command;
                let output = Command::new("tasklist")
                    .args(&["/FI", &format!("PID eq {}", pid)])
                    .output();
                    
                matches!(output, Ok(output) if output.status.success() && 
                        String::from_utf8_lossy(&output.stdout).contains(&pid.to_string()))
            }
        } else {
            false
        }
    }
}

fn extract_log_level(line: &str) -> String {
    if line.contains("[ERROR]") || line.contains("ERROR") {
        "ERROR".to_string()
    } else if line.contains("[WARN]") || line.contains("WARN") {
        "WARN".to_string()  
    } else if line.contains("[INFO]") || line.contains("INFO") {
        "INFO".to_string()
    } else if line.contains("[DEBUG]") || line.contains("DEBUG") {
        "DEBUG".to_string()
    } else {
        "INFO".to_string()
    }
}