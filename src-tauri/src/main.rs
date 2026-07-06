// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Serialize;
use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::thread;
use std::time::{Duration, Instant};

#[derive(Serialize, Clone)]
struct OllamaStatus {
    running: bool,
    model_available: bool,
    model_name: String,
    message: String,
}

fn find_ollama_exe() -> Option<PathBuf> {
    let mut candidates = vec![];
    if let Ok(local_app_data) = std::env::var("LOCALAPPDATA") {
        candidates.push(PathBuf::from(local_app_data).join("Programs").join("Ollama").join("ollama.exe"));
    }
    if let Ok(program_files) = std::env::var("PROGRAMFILES") {
        candidates.push(PathBuf::from(program_files).join("Ollama").join("ollama.exe"));
    }
    if let Ok(program_files_x86) = std::env::var("PROGRAMFILES(X86)") {
        candidates.push(PathBuf::from(program_files_x86).join("Ollama").join("ollama.exe"));
    }
    if let Ok(path_var) = std::env::var("PATH") {
        for dir in path_var.split(';') {
            candidates.push(PathBuf::from(dir).join("ollama.exe"));
        }
    }
    for candidate in candidates {
        if candidate.exists() {
            return Some(candidate);
        }
    }
    None
}

fn ollama_api_get(path: &str) -> Result<serde_json::Value, String> {
    let url = format!("http://127.0.0.1:11434{}", path);
    let client = reqwest::blocking::Client::builder()
        .timeout(Duration::from_secs(5))
        .build()
        .map_err(|e| e.to_string())?;
    let resp = client.get(&url).send().map_err(|e| e.to_string())?;
    if !resp.status().is_success() {
        return Err(format!("HTTP {}", resp.status()));
    }
    resp.json().map_err(|e| e.to_string())
}

fn is_ollama_running() -> bool {
    ollama_api_get("/api/tags").is_ok()
}

fn is_model_available(model: &str) -> bool {
    match ollama_api_get("/api/tags") {
        Ok(json) => {
            if let Some(models) = json.get("models").and_then(|m| m.as_array()) {
                models.iter().any(|m| {
                    m.get("name")
                        .and_then(|n| n.as_str())
                        .map(|n| n == model)
                        .unwrap_or(false)
                })
            } else {
                false
            }
        }
        Err(_) => false,
    }
}

fn warmup_model(model: &str) -> Result<(), String> {
    let client = reqwest::blocking::Client::builder()
        .timeout(Duration::from_secs(120))
        .build()
        .map_err(|e| e.to_string())?;
    let resp = client
        .post("http://127.0.0.1:11434/api/generate")
        .json(&serde_json::json!({
            "model": model,
            "prompt": "",
            "keep_alive": "10m",
            "options": { "num_predict": 1 }
        }))
        .send()
        .map_err(|e| e.to_string())?;
    if !resp.status().is_success() {
        return Err(format!("warmup HTTP {}", resp.status()));
    }
    Ok(())
}

#[tauri::command]
fn start_ollama() -> Result<OllamaStatus, String> {
    let model = "qwen2.5:7b";

    if is_ollama_running() {
        let model_available = is_model_available(model);
        let message = if model_available {
            format!("Ollama en marcha. Modelo {} listo.", model)
        } else {
            format!("Ollama en marcha, pero el modelo {} no está descargado.", model)
        };
        if model_available {
            let _ = warmup_model(model);
        }
        return Ok(OllamaStatus {
            running: true,
            model_available,
            model_name: model.to_string(),
            message,
        });
    }

    let ollama_exe = find_ollama_exe().ok_or_else(|| {
        "No se encontró ollama.exe. ¿Está Ollama instalado?".to_string()
    })?;

    let _child = Command::new(&ollama_exe)
        .arg("serve")
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|e| format!("No se pudo iniciar Ollama: {}", e))?;

    let start = Instant::now();
    let mut running = false;
    while start.elapsed() < Duration::from_secs(30) {
        if is_ollama_running() {
            running = true;
            break;
        }
        thread::sleep(Duration::from_millis(800));
    }

    if !running {
        return Err("Ollama no respondió después de 30 segundos.".to_string());
    }

    let model_available = is_model_available(model);
    let message = if model_available {
        format!("Ollama iniciado. Modelo {} listo.", model)
    } else {
        format!(
            "Ollama iniciado, pero el modelo {} no está descargado. Cierra la app, abre una terminal y ejecuta: ollama pull {}",
            model, model
        )
    };

    if model_available {
        let _ = warmup_model(model);
    }

    Ok(OllamaStatus {
        running: true,
        model_available,
        model_name: model.to_string(),
        message,
    })
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![start_ollama])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
