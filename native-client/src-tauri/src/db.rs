use base64::{engine::general_purpose::STANDARD, Engine};
use rusqlite::{types::Value as Sql, Connection};
use serde::Deserialize;
use serde_json::{Map, Value as Json};
use std::{fs, path::PathBuf, sync::Mutex};

use crate::sql_guard::{assert_data, assert_read, assert_transaction_control};

/// Esquema enviado por el renderer (fuente única: utils/dbSchema.ts).
#[derive(Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Schema {
    create_tables: Vec<String>,
    create_indexes: Vec<String>,
    migrations: Vec<String>,
    seed: Vec<String>,
    sync_tables: Vec<SyncTable>,
}

#[derive(Deserialize, Clone)]
pub struct SyncTable {
    table: String,
    pk: Vec<String>,
}

#[derive(Default)]
struct Inner {
    conn: Option<Connection>,
    schema: Option<Schema>,
}

pub struct Db {
    path: PathBuf,
    inner: Mutex<Inner>,
}

fn e<T: ToString>(err: T) -> String {
    err.to_string()
}

fn to_sql(v: &Json) -> Sql {
    match v {
        Json::Null => Sql::Null,
        Json::Bool(b) => Sql::Integer(*b as i64),
        Json::Number(n) => n.as_i64().map(Sql::Integer).unwrap_or_else(|| Sql::Real(n.as_f64().unwrap_or(0.0))),
        Json::String(s) => Sql::Text(s.clone()),
        other => Sql::Text(other.to_string()),
    }
}

fn to_json(v: Sql) -> Json {
    match v {
        Sql::Null => Json::Null,
        Sql::Integer(i) => Json::from(i),
        Sql::Real(f) => Json::from(f),
        Sql::Text(s) => Json::String(s),
        Sql::Blob(b) => Json::String(STANDARD.encode(b)),
    }
}

fn open(path: &PathBuf, schema: &Schema) -> Result<Connection, String> {
    let conn = Connection::open(path).map_err(e)?;
    conn.pragma_update(None, "journal_mode", "WAL").map_err(e)?;
    conn.pragma_update(None, "foreign_keys", "ON").map_err(e)?;
    for sql in &schema.create_tables {
        conn.execute_batch(sql).map_err(e)?;
    }
    // Las migraciones agregan columnas que los índices referencian: van antes y se toleran duplicadas.
    for sql in &schema.migrations {
        let _ = conn.execute(sql, []);
    }
    for sql in &schema.create_indexes {
        let _ = conn.execute_batch(sql);
    }
    let accounts: i64 = conn.query_row("SELECT COUNT(*) FROM account", [], |r| r.get(0)).map_err(e)?;
    if accounts == 0 {
        for sql in &schema.seed {
            conn.execute_batch(sql).map_err(e)?;
        }
    }
    Ok(conn)
}

fn query(conn: &Connection, sql: &str, params: &[Json]) -> Result<Vec<Map<String, Json>>, String> {
    let mut stmt = conn.prepare(sql).map_err(e)?;
    let cols: Vec<String> = stmt.column_names().iter().map(|c| c.to_string()).collect();
    let bound: Vec<Sql> = params.iter().map(to_sql).collect();
    let rows = stmt
        .query_map(rusqlite::params_from_iter(bound), |row| {
            let mut m = Map::new();
            for (i, c) in cols.iter().enumerate() {
                m.insert(c.clone(), to_json(row.get::<_, Sql>(i)?));
            }
            Ok(m)
        })
        .map_err(e)?;
    rows.collect::<Result<_, _>>().map_err(e)
}

fn table_columns(conn: &Connection, pragma: &str) -> Result<Vec<String>, String> {
    let mut stmt = conn.prepare(pragma).map_err(e)?;
    let names = stmt.query_map([], |r| r.get::<_, String>(1)).map_err(e)?;
    names.collect::<Result<_, _>>().map_err(e)
}

/// UPSERT de merge (LWW por updated_at). Espejo de buildMergeStatement en utils/dbSchema.ts.
fn merge_statement(table: &str, pk: &[String], cols: &[String]) -> String {
    let col_list = cols.join(", ");
    let set = cols
        .iter()
        .filter(|c| !pk.contains(c))
        .map(|c| format!("{c}=excluded.{c}"))
        .collect::<Vec<_>>()
        .join(", ");
    format!(
        "INSERT INTO main.{table} ({col_list}) SELECT {col_list} FROM remote.{table} WHERE 1 \
         ON CONFLICT({}) DO UPDATE SET {set} WHERE excluded.updated_at > {table}.updated_at",
        pk.join(", ")
    )
}

impl Db {
    pub fn new(path: PathBuf) -> Self {
        Self { path, inner: Mutex::new(Inner::default()) }
    }

    fn with<R>(&self, f: impl FnOnce(&Connection, &Schema) -> Result<R, String>) -> Result<R, String> {
        let g = self.inner.lock().map_err(e)?;
        match (&g.conn, &g.schema) {
            (Some(c), Some(s)) => f(c, s),
            _ => Err("Base de datos no inicializada".into()),
        }
    }

    pub fn init(&self, schema: Schema) -> Result<(), String> {
        if let Some(dir) = self.path.parent() {
            fs::create_dir_all(dir).map_err(e)?;
        }
        let mut g = self.inner.lock().map_err(e)?;
        if g.conn.is_none() {
            g.conn = Some(open(&self.path, &schema)?);
        }
        g.schema = Some(schema);
        Ok(())
    }

    /// Cierra la conexión (checkpoint del WAL incluido), corre `f` sobre el archivo y reabre.
    fn reopen_around(&self, f: impl FnOnce() -> Result<(), String>) -> Result<(), String> {
        let mut g = self.inner.lock().map_err(e)?;
        let schema = g.schema.clone().ok_or("Base de datos no inicializada")?;
        if let Some(c) = g.conn.take() {
            let _ = c.pragma_update(None, "wal_checkpoint", "FULL");
            c.close().map_err(|(_, err)| e(err))?;
        }
        let result = f();
        g.conn = Some(open(&self.path, &schema)?);
        result
    }

    pub fn exec(&self, sql: &str) -> Result<(), String> {
        assert_transaction_control(sql)?;
        self.with(|c, _| c.execute_batch(sql).map_err(e))
    }

    pub fn run(&self, sql: &str, params: &[Json]) -> Result<(), String> {
        assert_data(sql)?;
        self.with(|c, _| {
            let bound: Vec<Sql> = params.iter().map(to_sql).collect();
            c.prepare(sql).map_err(e)?.execute(rusqlite::params_from_iter(bound)).map_err(e)?;
            Ok(())
        })
    }

    pub fn get_all(&self, sql: &str, params: &[Json]) -> Result<Vec<Map<String, Json>>, String> {
        assert_read(sql)?;
        self.with(|c, _| query(c, sql, params))
    }

    pub fn get_first(&self, sql: &str, params: &[Json]) -> Result<Option<Map<String, Json>>, String> {
        Ok(self.get_all(sql, params)?.into_iter().next())
    }

    pub fn read_base64(&self) -> Result<String, String> {
        self.with(|c, _| {
            c.pragma_update(None, "wal_checkpoint", "FULL").map_err(e)?;
            Ok(STANDARD.encode(fs::read(&self.path).map_err(e)?))
        })
    }

    pub fn write_base64(&self, b64: &str) -> Result<(), String> {
        let bytes = STANDARD.decode(b64).map_err(e)?;
        self.reopen_around(|| fs::write(&self.path, bytes).map_err(e))
    }

    pub fn import_file(&self, from: &PathBuf) -> Result<(), String> {
        self.reopen_around(|| fs::copy(from, &self.path).map(|_| ()).map_err(e))
    }

    pub fn export_file(&self, to: &PathBuf) -> Result<(), String> {
        self.with(|c, _| {
            c.pragma_update(None, "wal_checkpoint", "FULL").map_err(e)?;
            fs::copy(&self.path, to).map(|_| ()).map_err(e)
        })
    }

    /// Merge por registro: ATTACH de la DB remota y UPSERT con LWW por updated_at.
    pub fn merge_base64(&self, b64: &str) -> Result<(), String> {
        let tmp = self.path.with_file_name("_sync_remote.db");
        fs::write(&tmp, STANDARD.decode(b64).map_err(e)?).map_err(e)?;
        let result = self.with(|c, schema| {
            c.execute("ATTACH DATABASE ?1 AS remote", [tmp.to_string_lossy().as_ref()]).map_err(e)?;
            let merged = (|| {
                c.execute_batch("BEGIN")?;
                for SyncTable { table, pk } in &schema.sync_tables {
                    let local = table_columns(c, &format!("PRAGMA table_info({table})"))
                        .map_err(|m| rusqlite::Error::ToSqlConversionFailure(m.into()))?;
                    let remote = table_columns(c, &format!("PRAGMA remote.table_info({table})"))
                        .map_err(|m| rusqlite::Error::ToSqlConversionFailure(m.into()))?;
                    let cols: Vec<String> = local.into_iter().filter(|x| remote.contains(x)).collect();
                    if !cols.iter().any(|x| x == "updated_at") {
                        continue;
                    }
                    c.execute_batch(&merge_statement(table, pk, &cols))?;
                }
                c.execute_batch("COMMIT")
            })();
            if merged.is_err() {
                let _ = c.execute_batch("ROLLBACK");
            }
            let _ = c.execute_batch("DETACH DATABASE remote");
            merged.map_err(e)
        });
        let _ = fs::remove_file(&tmp);
        result
    }

    pub fn signature(&self) -> Result<String, String> {
        self.with(|c, schema| {
            let (mut rows, mut sum, mut max) = (0i64, 0i64, 0i64);
            for t in &schema.sync_tables {
                let (n, s, m): (i64, i64, i64) = c
                    .query_row(
                        &format!("SELECT COUNT(*), COALESCE(SUM(updated_at),0), COALESCE(MAX(updated_at),0) FROM {}", t.table),
                        [],
                        |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
                    )
                    .map_err(e)?;
                rows += n;
                sum += s;
                max = max.max(m);
            }
            Ok(format!("{rows}:{sum}:{max}"))
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn schema() -> Schema {
        Schema {
            create_tables: vec![
                "CREATE TABLE IF NOT EXISTS account (account_id TEXT PRIMARY KEY, name TEXT, updated_at INTEGER NOT NULL DEFAULT 0)".into(),
            ],
            create_indexes: vec![],
            migrations: vec![],
            seed: vec!["INSERT INTO account VALUES ('seed','Seed',1)".into()],
            sync_tables: vec![SyncTable { table: "account".into(), pk: vec!["account_id".into()] }],
        }
    }

    fn db(name: &str) -> Db {
        let path = std::env::temp_dir().join(format!("chiro_test_{name}_{}.db", std::process::id()));
        let _ = fs::remove_file(&path);
        let d = Db::new(path);
        d.init(schema()).unwrap();
        d
    }

    #[test]
    fn seeds_once_and_never_runs_a_trailing_statement() {
        let d = db("seed");
        assert_eq!(d.get_all("SELECT * FROM account", &[]).unwrap().len(), 1);
        // SQLite solo prepara la primera sentencia: el resto se ignora, nunca se ejecuta.
        let _ = d.get_all("SELECT 1; DROP TABLE account", &[]);
        assert_eq!(d.get_all("SELECT * FROM account", &[]).unwrap().len(), 1);
    }

    #[test]
    fn merge_is_last_writer_wins() {
        let local = db("merge_local");
        let remote = db("merge_remote");
        local.run("INSERT INTO account VALUES ('a','local-new',50)", &[]).unwrap();
        local.run("INSERT INTO account VALUES ('b','local-old',5)", &[]).unwrap();
        remote.run("INSERT INTO account VALUES ('a','remote-old',10)", &[]).unwrap();
        remote.run("INSERT INTO account VALUES ('b','remote-new',20)", &[]).unwrap();
        remote.run("INSERT INTO account VALUES ('c','remote-only',30)", &[]).unwrap();

        local.merge_base64(&remote.read_base64().unwrap()).unwrap();

        let name = |id: &str| {
            let rows = local.get_all("SELECT name FROM account WHERE account_id = ?", &[id.into()]).unwrap();
            rows[0]["name"].as_str().unwrap().to_string()
        };
        assert_eq!((name("a"), name("b"), name("c")), ("local-new".into(), "remote-new".into(), "remote-only".into()));
        assert!(local.get_all("PRAGMA database_list", &[]).is_err());
    }

    #[test]
    fn write_base64_replaces_the_database() {
        let d = db("write");
        let other = db("write_src");
        other.run("INSERT INTO account VALUES ('x','from-backup',9)", &[]).unwrap();
        d.write_base64(&other.read_base64().unwrap()).unwrap();
        assert!(d.get_first("SELECT 1 FROM account WHERE account_id = 'x'", &[]).unwrap().is_some());
    }
}
