use base64::Engine;
use serde_json::Value;
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tauri::{AppHandle, Emitter, Manager, State, WindowEvent};

struct CloseGuardState {
    force_close: Arc<AtomicBool>,
}

fn migrate_legacy_app_data(legacy_dir: &Path, new_dir: &Path) {
    if !legacy_dir.exists() {
        return;
    }

    let legacy_settings = legacy_dir.join("settings.json");
    let new_settings = new_dir.join("settings.json");
    if legacy_settings.exists() && !new_settings.exists() {
        let _ = fs::copy(&legacy_settings, &new_settings);
    }

    let legacy_bills = legacy_dir.join("bills");
    let new_bills = new_dir.join("bills");
    if legacy_bills.exists() {
        let new_has_bills = new_bills.exists()
            && fs::read_dir(&new_bills)
                .map(|mut it| it.any(|e| e.ok().is_some()))
                .unwrap_or(false);
        if !new_has_bills {
            let _ = fs::create_dir_all(&new_bills);
            if let Ok(entries) = fs::read_dir(&legacy_bills) {
                for entry in entries.flatten() {
                    let src = entry.path();
                    if src.is_file() {
                        if let Some(file_name) = src.file_name() {
                            let dst = new_bills.join(file_name);
                            if !dst.exists() {
                                let _ = fs::copy(&src, &dst);
                            }
                        }
                    }
                }
            }
        }
    }
}

fn app_data_dir() -> PathBuf {
    let base = dirs::config_dir()
        .or_else(dirs::data_dir)
        .unwrap_or_else(|| PathBuf::from("."));
    let dir = base.join("WorkBills");
    let _ = fs::create_dir_all(&dir);
    // Seamlessly carry over settings and default bills from legacy %APPDATA%\weekly-work-billing
    migrate_legacy_app_data(&base.join("weekly-work-billing"), &dir);
    dir
}

fn default_bills_dir() -> PathBuf {
    let dir = app_data_dir().join("bills");
    let _ = fs::create_dir_all(&dir);
    dir
}

fn resolve_storage_dir(storage_path: &str) -> PathBuf {
    let trimmed = storage_path.trim();
    if trimmed.is_empty() {
        default_bills_dir()
    } else {
        PathBuf::from(trimmed)
    }
}

#[tauri::command]
fn get_default_storage_path() -> String {
    default_bills_dir().to_string_lossy().to_string()
}

#[tauri::command]
fn get_settings() -> Result<Option<Value>, String> {
    let path = app_data_dir().join("settings.json");
    if !path.exists() {
        return Ok(None);
    }
    let raw = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    let parsed: Value = serde_json::from_str(&raw).map_err(|e| e.to_string())?;
    Ok(Some(parsed))
}

#[tauri::command]
fn save_settings(settings: Value) -> Result<(), String> {
    let path = app_data_dir().join("settings.json");
    let serialized = serde_json::to_string_pretty(&settings).map_err(|e| e.to_string())?;
    fs::write(&path, serialized).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_history(storage_path: String) -> Result<Vec<Value>, String> {
    let dir = resolve_storage_dir(&storage_path);
    if !dir.exists() {
        return Ok(Vec::new());
    }

    let mut bills_map: HashMap<String, Value> = HashMap::new();
    let entries = fs::read_dir(&dir).map_err(|e| e.to_string())?;

    for entry in entries.flatten() {
        let path = entry.path();
        if path.extension().and_then(|s| s.to_str()) != Some("json") {
            continue;
        }
        if let Ok(raw) = fs::read_to_string(&path) {
            if let Ok(val) = serde_json::from_str::<Value>(&raw) {
                if let Some(id) = val.get("id").and_then(|v| v.as_str()) {
                    bills_map.insert(id.to_string(), val);
                }
            }
        }
    }

    let mut history: Vec<Value> = bills_map.into_values().collect();
    history.sort_by(|a, b| {
        let da = a.get("date").and_then(|v| v.as_str()).unwrap_or("");
        let db = b.get("date").and_then(|v| v.as_str()).unwrap_or("");
        db.cmp(da)
    });

    Ok(history)
}

#[tauri::command]
fn save_bill(storage_path: String, bill: Value) -> Result<String, String> {
    let dir = resolve_storage_dir(&storage_path);
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;

    let bill_id = bill
        .get("id")
        .and_then(|v| v.as_str())
        .ok_or_else(|| "Bill missing id".to_string())?;

    // Remove ghost files with the same ID if the title/date changed
    if let Ok(entries) = fs::read_dir(&dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|s| s.to_str()) != Some("json") {
                continue;
            }
            if let Ok(raw) = fs::read_to_string(&path) {
                if let Ok(existing) = serde_json::from_str::<Value>(&raw) {
                    if existing.get("id").and_then(|v| v.as_str()) == Some(bill_id) {
                        let _ = fs::remove_file(&path);
                    }
                }
            }
        }
    }

    let date_raw = bill
        .get("date")
        .and_then(|v| v.as_str())
        .unwrap_or("1970-01-01");
    let date_str = date_raw.split('T').next().unwrap_or("1970-01-01");
    let title = bill
        .get("title")
        .and_then(|v| v.as_str())
        .unwrap_or("untitled");
    let safe_title: String = title
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() { c.to_ascii_lowercase() } else { '_' })
        .collect();

    let file_name = format!("bill-{}-{}.json", date_str, safe_title);
    let file_path = dir.join(file_name);
    let serialized = serde_json::to_string_pretty(&bill).map_err(|e| e.to_string())?;
    fs::write(&file_path, serialized).map_err(|e| e.to_string())?;

    Ok(file_path.to_string_lossy().to_string())
}

#[tauri::command]
fn delete_bill(storage_path: String, bill_id: String) -> Result<bool, String> {
    let dir = resolve_storage_dir(&storage_path);
    if !dir.exists() {
        return Ok(false);
    }

    let mut deleted = false;
    if let Ok(entries) = fs::read_dir(&dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|s| s.to_str()) != Some("json") {
                continue;
            }
            if let Ok(raw) = fs::read_to_string(&path) {
                if let Ok(existing) = serde_json::from_str::<Value>(&raw) {
                    if existing.get("id").and_then(|v| v.as_str()) == Some(bill_id.as_str()) {
                        if fs::remove_file(&path).is_ok() {
                            deleted = true;
                        }
                    }
                }
            }
        }
    }

    Ok(deleted)
}

#[tauri::command]
fn read_logo_data_uri(logo_path: String) -> Result<Option<String>, String> {
    let trimmed = logo_path.trim();
    if trimmed.is_empty() {
        return Ok(None);
    }
    let path = Path::new(trimmed);
    if !path.exists() {
        return Ok(None);
    }
    let ext = path
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("png")
        .to_ascii_lowercase();
    let mime = match ext.as_str() {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "svg" => "image/svg+xml",
        "webp" => "image/webp",
        "ico" => "image/x-icon",
        "bmp" => "image/bmp",
        _ => "image/png",
    };
    let bytes = fs::read(path).map_err(|e| e.to_string())?;
    let b64 = base64::engine::general_purpose::STANDARD.encode(bytes);
    Ok(Some(format!("data:{};base64,{}", mime, b64)))
}

#[tauri::command]
fn write_text_file(file_path: String, content: String) -> Result<(), String> {
    fs::write(&file_path, content).map_err(|e| e.to_string())
}

fn find_headless_browser() -> Option<PathBuf> {
    #[cfg(target_os = "windows")]
    {
        let mut candidates: Vec<PathBuf> = vec![
            PathBuf::from(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
            PathBuf::from(r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"),
            PathBuf::from(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
            PathBuf::from(r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"),
        ];
        if let Ok(local) = std::env::var("LOCALAPPDATA") {
            candidates.insert(
                0,
                PathBuf::from(local).join(r"Google\Chrome\Application\chrome.exe"),
            );
        }
        return candidates.into_iter().find(|p| p.exists());
    }
    #[cfg(not(target_os = "windows"))]
    {
        let candidates = [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/usr/bin/google-chrome",
            "/usr/bin/chromium",
            "/usr/bin/chromium-browser",
        ];
        return candidates.iter().map(PathBuf::from).find(|p| p.exists());
    }
}

#[tauri::command]
fn export_html_to_pdf(html: String, output_pdf_path: String) -> Result<bool, String> {
    let browser = match find_headless_browser() {
        Some(b) => b,
        None => return Ok(false),
    };

    let tmp_dir = std::env::temp_dir();
    let stamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let tmp_html = tmp_dir.join(format!("workbills-export-{}.html", stamp));
    fs::write(&tmp_html, &html).map_err(|e| e.to_string())?;

    let html_url = format!(
        "file:///{}",
        tmp_html.to_string_lossy().replace('\\', "/")
    );

    let mut cmd = Command::new(browser);
    cmd.arg("--headless=new")
        .arg("--disable-gpu")
        .arg("--no-pdf-header-footer")
        .arg(format!("--print-to-pdf={}", output_pdf_path))
        .arg(&html_url);

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000); // CREATE_NO_WINDOW
    }

    let status = cmd.status();

    let _ = fs::remove_file(&tmp_html);

    match status {
        Ok(s) if s.success() && Path::new(&output_pdf_path).exists() => Ok(true),
        _ => Ok(false),
    }
}

#[tauri::command]
fn force_close_window(app: AppHandle, state: State<'_, CloseGuardState>) {
    state.force_close.store(true, Ordering::SeqCst);
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.close();
    } else {
        app.exit(0);
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let force_close = Arc::new(AtomicBool::new(false));
    let close_flag_for_event = force_close.clone();

    let mut builder = tauri::Builder::default();

    #[cfg(desktop)]
    {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                if window.is_minimized().unwrap_or(false) {
                    let _ = window.unminimize();
                }
                if !window.is_visible().unwrap_or(true) {
                    let _ = window.show();
                }
                let _ = window.set_focus();
            }
        }));
    }

    builder
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .manage(CloseGuardState { force_close })
        .on_window_event(move |window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if !close_flag_for_event.load(Ordering::SeqCst) {
                    api.prevent_close();
                    let _ = window.emit("window-close-request", ());
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_default_storage_path,
            get_settings,
            save_settings,
            get_history,
            save_bill,
            delete_bill,
            read_logo_data_uri,
            write_text_file,
            export_html_to_pdf,
            force_close_window,
        ])
        .run(tauri::generate_context!())
        .expect("error while running WorkBills Tauri application");
}
