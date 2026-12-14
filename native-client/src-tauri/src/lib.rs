mod db;
mod sql_guard;

use db::{Db, Schema};
use serde::Serialize;
use serde_json::{Map, Value as Json};
use std::{
    path::PathBuf,
    sync::{Arc, Mutex},
};
use tauri::{
    webview::Color, AppHandle, Manager, State, Url, WebviewUrl, WebviewWindowBuilder, WindowEvent,
};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;
use tokio::sync::oneshot;

type Cmd<T> = Result<T, String>;

/// Resultado de operaciones que pueden completarse, cancelarse o fallar (mismo contrato que el renderer ya usaba).
#[derive(Serialize, Default)]
struct Outcome {
    #[serde(skip_serializing_if = "Option::is_none")]
    success: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    canceled: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    error: Option<String>,
}

impl Outcome {
    fn ok() -> Self {
        Self { success: Some(true), ..Default::default() }
    }
    fn canceled() -> Self {
        Self { canceled: Some(true), ..Default::default() }
    }
    fn from(r: Cmd<()>) -> Self {
        match r {
            Ok(()) => Self::ok(),
            Err(error) => Self { error: Some(error), ..Default::default() },
        }
    }
}

// ── Base de datos ─────────────────────────────────────────────────────────────

#[tauri::command(async)]
fn db_init(db: State<Db>, schema: Schema) -> Cmd<()> {
    db.init(schema)
}

#[tauri::command(async)]
fn db_exec(db: State<Db>, sql: String) -> Cmd<()> {
    db.exec(&sql)
}

#[tauri::command(async)]
fn db_run(db: State<Db>, sql: String, params: Option<Vec<Json>>) -> Cmd<()> {
    db.run(&sql, &params.unwrap_or_default())
}

#[tauri::command(async)]
fn db_get_all(db: State<Db>, sql: String, params: Option<Vec<Json>>) -> Cmd<Vec<Map<String, Json>>> {
    db.get_all(&sql, &params.unwrap_or_default())
}

#[tauri::command(async)]
fn db_get_first(db: State<Db>, sql: String, params: Option<Vec<Json>>) -> Cmd<Option<Map<String, Json>>> {
    db.get_first(&sql, &params.unwrap_or_default())
}

#[tauri::command(async)]
fn db_read_base64(db: State<Db>) -> Cmd<String> {
    db.read_base64()
}

#[tauri::command(async)]
fn db_write_base64(db: State<Db>, base64: String) -> Outcome {
    Outcome::from(db.write_base64(&base64))
}

#[tauri::command(async)]
fn db_merge_base64(db: State<Db>, base64: String) -> Outcome {
    Outcome::from(db.merge_base64(&base64))
}

#[tauri::command(async)]
fn db_signature(db: State<Db>) -> Cmd<String> {
    db.signature()
}

// ── Archivos (backup) ─────────────────────────────────────────────────────────

#[tauri::command(async)]
fn fs_import_db(app: AppHandle, db: State<Db>) -> Outcome {
    let picked = app
        .dialog()
        .file()
        .set_title("Importar base de datos")
        .add_filter("SQLite DB", &["db", "sqlite", "sqlite3"])
        .blocking_pick_file();
    let Some(path) = picked.and_then(|p| p.into_path().ok()) else { return Outcome::canceled() };
    Outcome::from(db.import_file(&path))
}

#[tauri::command(async)]
fn fs_export_db(app: AppHandle, db: State<Db>) -> Outcome {
    let name = format!(
        "gastos_backup_{}.db",
        std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_millis())
    );
    let picked = app
        .dialog()
        .file()
        .set_title("Exportar base de datos")
        .set_file_name(name)
        .add_filter("SQLite DB", &["db"])
        .blocking_save_file();
    let Some(path) = picked.and_then(|p| p.into_path().ok()) else { return Outcome::canceled() };
    Outcome::from(db.export_file(&path))
}

// ── Google OAuth (implicit flow en una ventana aislada, sin acceso a IPC) ─────

#[derive(Serialize)]
struct GoogleTokens {
    access_token: String,
    id_token: String,
}

type TokenSlot = Arc<Mutex<Option<oneshot::Sender<Cmd<GoogleTokens>>>>>;

fn send_once(slot: &TokenSlot, value: Cmd<GoogleTokens>) {
    if let Some(tx) = slot.lock().ok().and_then(|mut s| s.take()) {
        let _ = tx.send(value);
    }
}

fn tokens_from_redirect(url: &Url) -> Cmd<GoogleTokens> {
    let params: std::collections::HashMap<_, _> =
        url::form_urlencoded::parse(url.fragment().unwrap_or("").as_bytes()).into_owned().collect();
    match (params.get("access_token"), params.get("id_token")) {
        (Some(a), Some(i)) => Ok(GoogleTokens { access_token: a.clone(), id_token: i.clone() }),
        _ => Err(params.get("error").cloned().unwrap_or_else(|| "No se recibieron los tokens de Google".into())),
    }
}

#[tauri::command]
async fn auth_google_oauth(app: AppHandle, auth_url: String, redirect_uri: String) -> Cmd<GoogleTokens> {
    let url = Url::parse(&auth_url).map_err(|e| e.to_string())?;
    if url.scheme() != "https" || url.host_str() != Some("accounts.google.com") {
        return Err("OAuth URL must point to accounts.google.com".into());
    }
    if let Some(old) = app.get_webview_window("oauth") {
        let _ = old.destroy();
    }

    let (tx, rx) = oneshot::channel();
    let slot: TokenSlot = Arc::new(Mutex::new(Some(tx)));
    let nav_slot = slot.clone();

    let win = WebviewWindowBuilder::new(&app, "oauth", WebviewUrl::External(url))
        .title("Google")
        .inner_size(500.0, 650.0)
        .always_on_top(true)
        .on_navigation(move |next| {
            if next.as_str().starts_with(&redirect_uri) {
                send_once(&nav_slot, tokens_from_redirect(next));
                return false;
            }
            true
        })
        .build()
        .map_err(|e| e.to_string())?;

    let close_slot = slot.clone();
    win.on_window_event(move |ev| {
        if matches!(ev, WindowEvent::Destroyed) {
            send_once(&close_slot, Err("Autenticación cancelada".into()));
        }
    });

    let result = rx.await.unwrap_or_else(|_| Err("Autenticación cancelada".into()));
    let _ = win.destroy();
    result
}

// ── Ventana principal ─────────────────────────────────────────────────────────

/// La ventana principal solo muestra la app empaquetada; cualquier otra URL se abre afuera.
fn is_app_url(url: &Url) -> bool {
    matches!(url.scheme(), "tauri" | "about")
        || url.host_str() == Some("tauri.localhost")
        || (cfg!(debug_assertions) && url.host_str() == Some("localhost") && url.port() == Some(8081))
}

fn data_dir(app: &AppHandle) -> PathBuf {
    // Misma carpeta que usaba Electron (userData), para conservar gastos.db de instalaciones previas.
    app.path().config_dir().unwrap_or_else(|_| PathBuf::from(".")).join("Chiro")
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let handle = app.handle().clone();
            app.manage(Db::new(data_dir(&handle).join("gastos.db")));

            let nav_handle = handle.clone();
            WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title("Chiro")
                .inner_size(420.0, 800.0)
                .background_color(Color(11, 11, 15, 255))
                .on_navigation(move |url| {
                    if is_app_url(url) {
                        return true;
                    }
                    if matches!(url.scheme(), "https" | "mailto") {
                        let _ = nav_handle.opener().open_url(url.as_str(), None::<&str>);
                    }
                    false
                })
                .build()?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            db_init,
            db_exec,
            db_run,
            db_get_all,
            db_get_first,
            db_read_base64,
            db_write_base64,
            db_merge_base64,
            db_signature,
            fs_import_db,
            fs_export_db,
            auth_google_oauth,
        ])
        .run(tauri::generate_context!())
        .expect("error al iniciar Chiro");
}
