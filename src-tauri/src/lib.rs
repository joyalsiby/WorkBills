mod db;

use base64::Engine;
use serde_json::{Map, Value};
use std::fs;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;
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

const APP_PREF_KEYS: &[&str] = &[
    "storagePath",
    "logoPath",
    "theme",
    "density",
    "uiScale",
    "autoCheckUpdates",
    "autoDownloadUpdates",
];

fn read_raw_settings_json() -> Option<Value> {
    let path = app_data_dir().join("settings.json");
    if !path.exists() {
        return None;
    }
    let raw = fs::read_to_string(&path).ok()?;
    serde_json::from_str::<Value>(&raw).ok()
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
    // Store only machine-local app preferences in %APPDATA%\WorkBills\settings.json
    let mut app_prefs = Map::new();
    if let Some(obj) = settings.as_object() {
        for key in APP_PREF_KEYS {
            if let Some(val) = obj.get(*key) {
                app_prefs.insert((*key).to_string(), val.clone());
            }
        }
    }
    let path = app_data_dir().join("settings.json");
    let serialized = serde_json::to_string_pretty(&Value::Object(app_prefs))
        .map_err(|e| e.to_string())?;
    fs::write(&path, serialized).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_workspace_data(storage_path: String) -> Result<Value, String> {
    let dir = resolve_storage_dir(&storage_path);
    let legacy_settings = read_raw_settings_json();
    db::load_workspace_bundle(&dir, legacy_settings.as_ref())
}

#[tauri::command]
fn save_workspace_prefs(storage_path: String, workspace: Value) -> Result<(), String> {
    let dir = resolve_storage_dir(&storage_path);
    let mut conn = db::open_db(&dir)?;
    let obj = workspace
        .as_object()
        .ok_or_else(|| "Invalid workspace preferences object".to_string())?;
    db::write_workspace_prefs_conn(&mut conn, obj)
}

#[tauri::command]
fn export_workspace_backup(storage_path: String, output_path: String) -> Result<String, String> {
    let dir = resolve_storage_dir(&storage_path);
    let legacy_settings = read_raw_settings_json();
    let mut conn = db::open_db(&dir)?;
    let _ = db::ensure_migrated(&mut conn, &dir, legacy_settings.as_ref());
    drop(conn);
    let content = db::export_backup_json(&dir)?;
    fs::write(&output_path, content).map_err(|e| e.to_string())?;
    Ok(output_path)
}

#[tauri::command]
fn import_workspace_backup(storage_path: String, input_path: String) -> Result<Value, String> {
    let dir = resolve_storage_dir(&storage_path);
    let raw = fs::read_to_string(&input_path).map_err(|e| e.to_string())?;
    db::import_backup_json(&dir, &raw)
}

#[tauri::command]
fn get_history(storage_path: String) -> Result<Vec<Value>, String> {
    let dir = resolve_storage_dir(&storage_path);
    let legacy_settings = read_raw_settings_json();
    let mut conn = db::open_db(&dir)?;
    let _ = db::ensure_migrated(&mut conn, &dir, legacy_settings.as_ref())?;
    db::read_all_bills(&conn)
}

#[tauri::command]
fn save_bill(storage_path: String, bill: Value) -> Result<String, String> {
    let dir = resolve_storage_dir(&storage_path);
    let conn = db::open_db(&dir)?;
    db::upsert_bill_conn(&conn, &bill, false)?;
    Ok(db::db_file_path(&dir).to_string_lossy().to_string())
}

#[tauri::command]
fn delete_bill(storage_path: String, bill_id: String) -> Result<bool, String> {
    let dir = resolve_storage_dir(&storage_path);
    db::delete_bill_by_id(&dir, &bill_id)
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
    let target = Path::new(file_path.trim());
    let ext = target
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    if ext != "html" && ext != "htm" {
        return Err("Only .html export files can be written via write_text_file".to_string());
    }
    fs::write(target, content).map_err(|e| e.to_string())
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
        candidates.into_iter().find(|p| p.exists())
    }
    #[cfg(not(target_os = "windows"))]
    {
        let candidates = [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/usr/bin/google-chrome",
            "/usr/bin/chromium",
            "/usr/bin/chromium-browser",
        ];
        candidates.iter().map(PathBuf::from).find(|p| p.exists())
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

fn downloads_dir() -> PathBuf {
    let dir = dirs::download_dir().unwrap_or_else(|| app_data_dir().join("updates"));
    let _ = fs::create_dir_all(&dir);
    dir
}

fn is_allowed_update_url(url: &str) -> bool {
    url.starts_with("https://github.com/joyalsiby/WorkBills/releases/download/")
        || url.starts_with("https://objects.githubusercontent.com/")
}

fn sanitize_asset_filename(file_name: &str) -> Result<String, String> {
    let trimmed = file_name.trim();
    if trimmed.is_empty() || trimmed.contains("..") || trimmed.contains('/') || trimmed.contains('\\') {
        return Err("Invalid update filename".to_string());
    }
    let name = Path::new(trimmed)
        .file_name()
        .and_then(|s| s.to_str())
        .ok_or_else(|| "Invalid update filename".to_string())?;
    Ok(name.to_string())
}

const LATEST_MANIFEST_URL: &str =
    "https://github.com/joyalsiby/WorkBills/releases/latest/download/latest.json";
const LATEST_RELEASE_API_URL: &str =
    "https://api.github.com/repos/joyalsiby/WorkBills/releases/latest";
const LATEST_RELEASE_PAGE_URL: &str =
    "https://github.com/joyalsiby/WorkBills/releases/latest";

fn run_curl_capture(args: &[&str]) -> Result<String, String> {
    #[cfg(target_os = "windows")]
    let curl_bin = "curl.exe";
    #[cfg(not(target_os = "windows"))]
    let curl_bin = "curl";

    let mut cmd = Command::new(curl_bin);
    cmd.args(args).stderr(Stdio::piped());

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000); // CREATE_NO_WINDOW
    }

    let output = cmd
        .output()
        .map_err(|e| format!("Failed to invoke curl: {}", e))?;
    if !output.status.success() {
        let err_msg = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(if err_msg.is_empty() {
            "Network request failed".to_string()
        } else {
            err_msg
        });
    }
    Ok(String::from_utf8_lossy(&output.stdout).to_string())
}

fn build_redirect_release_payload(tag: &str) -> Value {
    let ver = tag.trim().trim_start_matches(['v', 'V']);
    let tag_name = format!("v{}", ver);
    let base_dl = format!(
        "https://github.com/joyalsiby/WorkBills/releases/download/{}",
        tag_name
    );
    let setup_name = format!("WorkBills_{}_x64-setup.exe", ver);
    let msi_name = format!("WorkBills_{}_x64_en-US.msi", ver);
    let portable_name = format!("WorkBills_{}_x64-portable.exe", ver);

    serde_json::json!({
        "tag_name": tag_name,
        "name": format!("WorkBills v{}", ver),
        "html_url": format!("https://github.com/joyalsiby/WorkBills/releases/tag/{}", tag_name),
        "published_at": "",
        "body": "",
        "assets": [
            {
                "name": setup_name,
                "browser_download_url": format!("{}/{}", base_dl, setup_name),
                "size": 0
            },
            {
                "name": msi_name,
                "browser_download_url": format!("{}/{}", base_dl, msi_name),
                "size": 0
            },
            {
                "name": portable_name,
                "browser_download_url": format!("{}/{}", base_dl, portable_name),
                "size": 0
            }
        ]
    })
}

#[tauri::command]
async fn fetch_latest_release() -> Result<Value, String> {
    tauri::async_runtime::spawn_blocking(move || {
        // 1. Primary (Zero API rate limit): static latest.json uploaded with each GitHub Release
        if let Ok(raw) = run_curl_capture(&[
            "-fsSL",
            "--connect-timeout",
            "8",
            "--max-time",
            "12",
            LATEST_MANIFEST_URL,
        ]) {
            if let Ok(val) = serde_json::from_str::<Value>(&raw) {
                if val
                    .get("tag_name")
                    .and_then(|v| v.as_str())
                    .map(|s| !s.trim().is_empty())
                    .unwrap_or(false)
                {
                    return Ok(val);
                }
            }
        }

        // 2. Fallback: GitHub REST API (gives full notes/sizes when not rate-limited)
        if let Ok(raw) = run_curl_capture(&[
            "-fsSL",
            "--connect-timeout",
            "8",
            "--max-time",
            "12",
            "-H",
            "Accept: application/vnd.github+json",
            "-H",
            "User-Agent: WorkBills-Updater",
            LATEST_RELEASE_API_URL,
        ]) {
            if let Ok(val) = serde_json::from_str::<Value>(&raw) {
                if val
                    .get("tag_name")
                    .and_then(|v| v.as_str())
                    .map(|s| !s.trim().is_empty())
                    .unwrap_or(false)
                {
                    return Ok(val);
                }
            }
        }

        // 3. Zero-API-rate-limit fallback: resolve /releases/latest -> /releases/tag/vX.Y.Z
        #[cfg(target_os = "windows")]
        let null_sink = "NUL";
        #[cfg(not(target_os = "windows"))]
        let null_sink = "/dev/null";

        let effective_url = run_curl_capture(&[
            "-fsSL",
            "-I",
            "-o",
            null_sink,
            "-w",
            "%{url_effective}",
            "--connect-timeout",
            "8",
            "--max-time",
            "12",
            LATEST_RELEASE_PAGE_URL,
        ])
        .map_err(|_| {
            "Unable to check for updates. Check your internet connection.".to_string()
        })?;

        if let Some((_, tag_part)) = effective_url.trim().rsplit_once("/releases/tag/") {
            let clean_tag = tag_part
                .split(['?', '#', '/'])
                .next()
                .unwrap_or("")
                .trim();
            if !clean_tag.is_empty() {
                return Ok(build_redirect_release_payload(clean_tag));
            }
        }

        Err("Unable to resolve latest release from GitHub.".to_string())
    })
    .await
    .map_err(|e| format!("Update check task error: {}", e))?
}

#[tauri::command]
async fn download_update_asset(
    app: AppHandle,
    url: String,
    file_name: String,
    total_size: u64,
) -> Result<String, String> {
    if !is_allowed_update_url(&url) {
        return Err("Refused to download from untrusted update URL".to_string());
    }
    let safe_name = sanitize_asset_filename(&file_name)?;

    tauri::async_runtime::spawn_blocking(move || {
        let dir = downloads_dir();
        let final_path = dir.join(&safe_name);
        let part_path = dir.join(format!("{}.part", safe_name));

        // Reuse already-downloaded verified installer if size matches GitHub release metadata
        if final_path.exists() && total_size > 0 {
            if let Ok(meta) = fs::metadata(&final_path) {
                if meta.len() == total_size {
                    let _ = app.emit(
                        "update-download-progress",
                        serde_json::json!({
                            "downloaded": total_size,
                            "total": total_size,
                            "percent": 100u64
                        }),
                    );
                    return Ok(final_path.to_string_lossy().to_string());
                }
            }
        }

        let _ = fs::remove_file(&part_path);

        let _ = app.emit(
            "update-download-progress",
            serde_json::json!({
                "downloaded": 0u64,
                "total": total_size,
                "percent": 0u64
            }),
        );

        #[cfg(target_os = "windows")]
        let curl_bin = "curl.exe";
        #[cfg(not(target_os = "windows"))]
        let curl_bin = "curl";

        let mut cmd = Command::new(curl_bin);
        cmd.arg("-f")
            .arg("-S")
            .arg("-L")
            .arg("-s")
            .arg("--connect-timeout")
            .arg("15")
            .arg("-o")
            .arg(&part_path)
            .arg(&url)
            .stdout(Stdio::null())
            .stderr(Stdio::piped());

        #[cfg(target_os = "windows")]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x08000000); // CREATE_NO_WINDOW
        }

        let mut child = cmd
            .spawn()
            .map_err(|e| format!("Failed to start download: {}", e))?;

        loop {
            match child.try_wait() {
                Ok(Some(status)) => {
                    if status.success() && part_path.exists() {
                        let final_bytes = fs::metadata(&part_path).map(|m| m.len()).unwrap_or(0);
                        if final_bytes == 0 {
                            let _ = fs::remove_file(&part_path);
                            return Err("Downloaded update file was empty".to_string());
                        }
                        if final_path.exists() {
                            let _ = fs::remove_file(&final_path);
                        }
                        if fs::rename(&part_path, &final_path).is_err() {
                            fs::copy(&part_path, &final_path)
                                .map_err(|e| format!("Failed to save downloaded update: {}", e))?;
                            let _ = fs::remove_file(&part_path);
                        }
                        let effective_total = if total_size > 0 { total_size } else { final_bytes };
                        let _ = app.emit(
                            "update-download-progress",
                            serde_json::json!({
                                "downloaded": final_bytes,
                                "total": effective_total,
                                "percent": 100u64
                            }),
                        );
                        return Ok(final_path.to_string_lossy().to_string());
                    } else {
                        let mut err_buf = String::new();
                        if let Some(mut stderr) = child.stderr.take() {
                            use std::io::Read;
                            let _ = stderr.read_to_string(&mut err_buf);
                        }
                        let _ = fs::remove_file(&part_path);
                        let msg = err_buf.trim();
                        return Err(if msg.is_empty() {
                            "Update download failed".to_string()
                        } else {
                            format!("Download failed: {}", msg)
                        });
                    }
                }
                Ok(None) => {
                    let downloaded = fs::metadata(&part_path).map(|m| m.len()).unwrap_or(0);
                    let percent = downloaded
                        .saturating_mul(100)
                        .checked_div(total_size)
                        .map(|p| p.min(99))
                        .unwrap_or(0);
                    let _ = app.emit(
                        "update-download-progress",
                        serde_json::json!({
                            "downloaded": downloaded,
                            "total": total_size,
                            "percent": percent
                        }),
                    );
                    std::thread::sleep(Duration::from_millis(120));
                }
                Err(e) => {
                    let _ = fs::remove_file(&part_path);
                    return Err(format!("Download interrupted: {}", e));
                }
            }
        }
    })
    .await
    .map_err(|e| format!("Download task error: {}", e))?
}

#[tauri::command]
fn launch_downloaded_update(file_path: String) -> Result<(), String> {
    let target = PathBuf::from(file_path.trim());
    if !target.exists() || !target.is_file() {
        return Err("Downloaded installer was not found on disk".to_string());
    }
    let ext = target
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    if ext != "exe" && ext != "msi" {
        return Err("Only .exe and .msi installers can be launched".to_string());
    }
    let canon_dir = fs::canonicalize(downloads_dir()).map_err(|e| e.to_string())?;
    let canon_target = fs::canonicalize(&target).map_err(|e| e.to_string())?;
    if !canon_target.starts_with(&canon_dir) {
        return Err("Installer must reside in the Downloads folder".to_string());
    }

    #[cfg(target_os = "windows")]
    {
        // Launch directly without cmd.exe shell parsing to avoid metacharacter injection
        if ext == "msi" {
            Command::new("msiexec.exe")
                .arg("/i")
                .arg(&canon_target)
                .spawn()
                .map_err(|e| format!("Failed to launch MSI installer: {}", e))?;
        } else {
            Command::new(&canon_target)
                .spawn()
                .map_err(|e| format!("Failed to launch installer: {}", e))?;
        }
        Ok(())
    }
    #[cfg(not(target_os = "windows"))]
    {
        Err("Installer launch is only supported on Windows".to_string())
    }
}

#[tauri::command]
fn reveal_in_folder(file_path: String) -> Result<(), String> {
    let target = PathBuf::from(file_path.trim());
    if !target.exists() {
        return Err("File not found".to_string());
    }
    #[cfg(target_os = "windows")]
    {
        Command::new("explorer.exe")
            .arg(format!("/select,{}", target.to_string_lossy()))
            .spawn()
            .map_err(|e| format!("Failed to open Explorer: {}", e))?;
        Ok(())
    }
    #[cfg(not(target_os = "windows"))]
    {
        Ok(())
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
            get_workspace_data,
            save_workspace_prefs,
            export_workspace_backup,
            import_workspace_backup,
            get_history,
            save_bill,
            delete_bill,
            read_logo_data_uri,
            write_text_file,
            export_html_to_pdf,
            fetch_latest_release,
            download_update_asset,
            launch_downloaded_update,
            reveal_in_folder,
            force_close_window,
        ])
        .run(tauri::generate_context!())
        .expect("error while running WorkBills Tauri application");
}
