use std::path::PathBuf;
use toast_core::{GameInstallation, discovery::discover_installations};

#[tauri::command]
fn scan_installations() -> Vec<GameInstallation> {
    let Some(home) = std::env::var_os("HOME").map(PathBuf::from) else {
        return Vec::new();
    };
    discover_installations(&home)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![scan_installations])
        .run(tauri::generate_context!())
        .expect("error while running Toast Launcher");
}
