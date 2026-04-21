use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct VideoMetadata {
    pub path: String,
    pub name: String,
    pub prompt: String,
}

#[tauri::command]
fn scan_videos(dir: String) -> Result<Vec<VideoMetadata>, String> {
    let path = Path::new(&dir);
    if !path.exists() {
        return Err("Path does not exist".to_string());
    }

    let mut videos = Vec::new();
    if let Ok(entries) = fs::read_dir(path) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().map_or(false, |ext| ext == "mp4") {
                let path_str = path.to_string_lossy().to_string();
                let name = path.file_name().unwrap_or_default().to_string_lossy().to_string();
                
                // Try to load metadata
                let meta_path = path.with_extension("mp4.json");
                let prompt = if meta_path.exists() {
                    fs::read_to_string(meta_path).unwrap_or_default()
                } else {
                    String::new()
                };

                videos.push(VideoMetadata {
                    path: path_str,
                    name,
                    prompt,
                });
            }
        }
    }
    Ok(videos)
}

#[tauri::command]
fn save_metadata(path: String, prompt: String) -> Result<(), String> {
    let video_path = Path::new(&path);
    let meta_path = video_path.with_extension("mp4.json");
    fs::write(meta_path, prompt).map_err(|e| e.to_string())
}

#[tauri::command]
fn move_video(src: String, dest_drive: String) -> Result<String, String> {
    let src_path = Path::new(&src);
    if !src_path.exists() {
        return Err("Source file not found".to_string());
    }

    let file_name = src_path.file_name().ok_or("Invalid file name")?;
    
    // Determine target directory
    let target_dir = if dest_drive.to_uppercase() == "C" {
        PathBuf::from("C:\\AIreels_TG")
    } else {
        PathBuf::from("D:\\AIreels_TG")
    };

    if !target_dir.exists() {
        fs::create_dir_all(&target_dir).map_err(|e| format!("Failed to create target dir: {}", e))?;
    }

    let dest_path = target_dir.join(file_name);
    
    // Cross-volume move: copy then delete
    fs::copy(src_path, &dest_path).map_err(|e| format!("Copy failed: {}", e))?;
    fs::remove_file(src_path).map_err(|e| format!("Delete original failed: {}", e))?;

    // Also move metadata if it exists
    let src_meta = src_path.with_extension("mp4.json");
    if src_meta.exists() {
        let dest_meta = dest_path.with_extension("mp4.json");
        let _ = fs::copy(&src_meta, &dest_meta);
        let _ = fs::remove_file(&src_meta);
    }

    Ok(dest_path.to_string_lossy().to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            scan_videos,
            save_metadata,
            move_video
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
