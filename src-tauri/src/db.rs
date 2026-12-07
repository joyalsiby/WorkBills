use rusqlite::{params, Connection, OptionalExtension};
use serde_json::{json, Map, Value};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

pub const DB_FILE_NAME: &str = "workbills.db";

const WORKSPACE_META_KEYS: &[(&str, &str)] = &[
    ("currencySymbol", "currency_symbol"),
    ("defaultClientId", "default_client_id"),
    ("billingSchedule", "billing_schedule"),
    ("senderProfile", "sender_profile"),
    ("invoiceNumbering", "invoice_numbering"),
    ("invoiceDefaults", "invoice_defaults"),
    ("exportOptions", "export_options"),
    ("taskTemplates", "task_templates"),
];

fn now_iso_stamp() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    format!("{}", secs)
}

pub fn db_file_path(storage_dir: &Path) -> PathBuf {
    storage_dir.join(DB_FILE_NAME)
}

pub fn open_db(storage_dir: &Path) -> Result<Connection, String> {
    fs::create_dir_all(storage_dir).map_err(|e| format!("Failed to create storage directory: {}", e))?;
    let path = db_file_path(storage_dir);
    let conn = Connection::open(&path)
        .map_err(|e| format!("Failed to open SQLite database at {}: {}", path.display(), e))?;

    // Single-file cloud-sync-safe configuration (no lingering -wal / -shm sidecars)
    conn.execute_batch(
        "
        PRAGMA journal_mode = DELETE;
        PRAGMA synchronous = FULL;
        PRAGMA foreign_keys = ON;
        PRAGMA busy_timeout = 5000;

        CREATE TABLE IF NOT EXISTS workspace_meta (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS clients (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          code TEXT,
          contact_name TEXT,
          email TEXT,
          phone TEXT,
          address TEXT,
          tax_id TEXT,
          default_currency_symbol TEXT,
          default_billing_cycle TEXT,
          default_payment_terms_days INTEGER,
          notes TEXT,
          sort_order INTEGER NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS bills (
          id TEXT PRIMARY KEY,
          invoice_number TEXT,
          date TEXT NOT NULL,
          due_date TEXT,
          billing_cycle TEXT,
          period_start TEXT,
          period_end TEXT,
          title TEXT NOT NULL,
          title_customized INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'draft',
          paid_at TEXT,
          po_number TEXT,
          client_id TEXT,
          client_snapshot_json TEXT,
          currency_symbol TEXT,
          discount_type TEXT,
          discount_value REAL,
          tax_label TEXT,
          tax_rate REAL,
          payment_instructions TEXT,
          notes TEXT,
          tasks_json TEXT NOT NULL DEFAULT '[]',
          raw_extra_json TEXT,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_bills_date ON bills(date DESC);
        CREATE INDEX IF NOT EXISTS idx_bills_client_id ON bills(client_id);
        CREATE INDEX IF NOT EXISTS idx_bills_status ON bills(status);
        CREATE INDEX IF NOT EXISTS idx_bills_invoice_number ON bills(invoice_number);
        ",
    )
    .map_err(|e| format!("Failed to initialize SQLite schema: {}", e))?;

    conn.execute(
        "INSERT OR IGNORE INTO workspace_meta (key, value) VALUES ('schema_version', '1')",
        [],
    )
    .map_err(|e| e.to_string())?;

    Ok(conn)
}

fn get_meta(conn: &Connection, key: &str) -> Result<Option<String>, String> {
    conn.query_row(
        "SELECT value FROM workspace_meta WHERE key = ?1",
        params![key],
        |row| row.get::<_, String>(0),
    )
    .optional()
    .map_err(|e| e.to_string())
}

fn set_meta(conn: &Connection, key: &str, value: &str) -> Result<(), String> {
    conn.execute(
        "INSERT INTO workspace_meta (key, value) VALUES (?1, ?2)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        params![key, value],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

fn opt_str<'a>(obj: &'a Map<String, Value>, key: &str) -> Option<&'a str> {
    obj.get(key)
        .and_then(|v| v.as_str())
        .map(|s| s.trim())
        .filter(|s| !s.is_empty())
}

fn upsert_client_conn(conn: &Connection, client: &Value, sort_order: i64) -> Result<(), String> {
    let obj = client
        .as_object()
        .ok_or_else(|| "Invalid client object".to_string())?;
    let id = opt_str(obj, "id").ok_or_else(|| "Client missing id".to_string())?;
    let name = opt_str(obj, "name").unwrap_or("Unnamed Client");
    let terms: Option<i64> = obj.get("defaultPaymentTermsDays").and_then(|v| v.as_i64());

    conn.execute(
        "INSERT INTO clients (
            id, name, code, contact_name, email, phone, address, tax_id,
            default_currency_symbol, default_billing_cycle, default_payment_terms_days,
            notes, sort_order, updated_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)
        ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            code = excluded.code,
            contact_name = excluded.contact_name,
            email = excluded.email,
            phone = excluded.phone,
            address = excluded.address,
            tax_id = excluded.tax_id,
            default_currency_symbol = excluded.default_currency_symbol,
            default_billing_cycle = excluded.default_billing_cycle,
            default_payment_terms_days = excluded.default_payment_terms_days,
            notes = excluded.notes,
            sort_order = excluded.sort_order,
            updated_at = excluded.updated_at",
        params![
            id,
            name,
            opt_str(obj, "code"),
            opt_str(obj, "contactName"),
            opt_str(obj, "email"),
            opt_str(obj, "phone"),
            opt_str(obj, "address"),
            opt_str(obj, "taxId"),
            opt_str(obj, "defaultCurrencySymbol"),
            opt_str(obj, "defaultBillingCycle"),
            terms,
            opt_str(obj, "notes"),
            sort_order,
            now_iso_stamp(),
        ],
    )
    .map_err(|e| format!("Failed to save client: {}", e))?;

    Ok(())
}

pub fn upsert_bill_conn(conn: &Connection, bill: &Value, ignore_if_exists: bool) -> Result<(), String> {
    let obj = bill
        .as_object()
        .ok_or_else(|| "Invalid bill object".to_string())?;
    let id = opt_str(obj, "id").ok_or_else(|| "Bill missing id".to_string())?;
    let date = opt_str(obj, "date").unwrap_or("1970-01-01T12:00:00.000Z");
    let title = obj
        .get("title")
        .and_then(|v| v.as_str())
        .unwrap_or("Untitled Bill");
    let title_customized: i64 = if obj
        .get("titleCustomized")
        .and_then(|v| v.as_bool())
        .unwrap_or(false)
    {
        1
    } else {
        0
    };
    let status = opt_str(obj, "status").unwrap_or("draft");
    let client_snapshot_json: Option<String> = obj
        .get("client")
        .filter(|v| v.is_object())
        .and_then(|v| serde_json::to_string(v).ok());
    let tasks_json: String = obj
        .get("tasks")
        .filter(|v| v.is_array())
        .and_then(|v| serde_json::to_string(v).ok())
        .unwrap_or_else(|| "[]".to_string());
    let discount_value: Option<f64> = obj.get("discountValue").and_then(|v| v.as_f64());
    let tax_rate: Option<f64> = obj.get("taxRate").and_then(|v| v.as_f64());

    let sql = if ignore_if_exists {
        "INSERT OR IGNORE INTO bills (
            id, invoice_number, date, due_date, billing_cycle, period_start, period_end,
            title, title_customized, status, paid_at, po_number, client_id,
            client_snapshot_json, currency_symbol, discount_type, discount_value,
            tax_label, tax_rate, payment_instructions, notes, tasks_json, raw_extra_json, updated_at
        ) VALUES (
            ?1, ?2, ?3, ?4, ?5, ?6, ?7,
            ?8, ?9, ?10, ?11, ?12, ?13,
            ?14, ?15, ?16, ?17,
            ?18, ?19, ?20, ?21, ?22, ?23, ?24
        )"
    } else {
        "INSERT INTO bills (
            id, invoice_number, date, due_date, billing_cycle, period_start, period_end,
            title, title_customized, status, paid_at, po_number, client_id,
            client_snapshot_json, currency_symbol, discount_type, discount_value,
            tax_label, tax_rate, payment_instructions, notes, tasks_json, raw_extra_json, updated_at
        ) VALUES (
            ?1, ?2, ?3, ?4, ?5, ?6, ?7,
            ?8, ?9, ?10, ?11, ?12, ?13,
            ?14, ?15, ?16, ?17,
            ?18, ?19, ?20, ?21, ?22, ?23, ?24
        )
        ON CONFLICT(id) DO UPDATE SET
            invoice_number = excluded.invoice_number,
            date = excluded.date,
            due_date = excluded.due_date,
            billing_cycle = excluded.billing_cycle,
            period_start = excluded.period_start,
            period_end = excluded.period_end,
            title = excluded.title,
            title_customized = excluded.title_customized,
            status = excluded.status,
            paid_at = excluded.paid_at,
            po_number = excluded.po_number,
            client_id = excluded.client_id,
            client_snapshot_json = excluded.client_snapshot_json,
            currency_symbol = excluded.currency_symbol,
            discount_type = excluded.discount_type,
            discount_value = excluded.discount_value,
            tax_label = excluded.tax_label,
            tax_rate = excluded.tax_rate,
            payment_instructions = excluded.payment_instructions,
            notes = excluded.notes,
            tasks_json = excluded.tasks_json,
            raw_extra_json = excluded.raw_extra_json,
            updated_at = excluded.updated_at"
    };

    conn.execute(
        sql,
        params![
            id,
            opt_str(obj, "invoiceNumber"),
            date,
            opt_str(obj, "dueDate"),
            opt_str(obj, "billingCycle"),
            opt_str(obj, "periodStart"),
            opt_str(obj, "periodEnd"),
            title,
            title_customized,
            status,
            opt_str(obj, "paidAt"),
            opt_str(obj, "poNumber"),
            opt_str(obj, "clientId"),
            client_snapshot_json,
            opt_str(obj, "currencySymbol"),
            opt_str(obj, "discountType"),
            discount_value,
            opt_str(obj, "taxLabel"),
            tax_rate,
            obj.get("paymentInstructions").and_then(|v| v.as_str()),
            obj.get("notes").and_then(|v| v.as_str()),
            tasks_json,
            Option::<String>::None,
            now_iso_stamp(),
        ],
    )
    .map_err(|e| format!("Failed to save bill: {}", e))?;

    Ok(())
}

pub fn read_all_bills(conn: &Connection) -> Result<Vec<Value>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT
                id, invoice_number, date, due_date, billing_cycle, period_start, period_end,
                title, title_customized, status, paid_at, po_number, client_id,
                client_snapshot_json, currency_symbol, discount_type, discount_value,
                tax_label, tax_rate, payment_instructions, notes, tasks_json
             FROM bills
             ORDER BY date DESC, updated_at DESC",
        )
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map([], |row| {
            let mut map = Map::new();
            let id: String = row.get(0)?;
            let invoice_number: Option<String> = row.get(1)?;
            let date: String = row.get(2)?;
            let due_date: Option<String> = row.get(3)?;
            let billing_cycle: Option<String> = row.get(4)?;
            let period_start: Option<String> = row.get(5)?;
            let period_end: Option<String> = row.get(6)?;
            let title: String = row.get(7)?;
            let title_customized: i64 = row.get(8)?;
            let status: Option<String> = row.get(9)?;
            let paid_at: Option<String> = row.get(10)?;
            let po_number: Option<String> = row.get(11)?;
            let client_id: Option<String> = row.get(12)?;
            let client_snapshot_json: Option<String> = row.get(13)?;
            let currency_symbol: Option<String> = row.get(14)?;
            let discount_type: Option<String> = row.get(15)?;
            let discount_value: Option<f64> = row.get(16)?;
            let tax_label: Option<String> = row.get(17)?;
            let tax_rate: Option<f64> = row.get(18)?;
            let payment_instructions: Option<String> = row.get(19)?;
            let notes: Option<String> = row.get(20)?;
            let tasks_json: String = row.get(21)?;

            map.insert("id".to_string(), Value::String(id));
            if let Some(v) = invoice_number {
                map.insert("invoiceNumber".to_string(), Value::String(v));
            }
            map.insert("date".to_string(), Value::String(date));
            if let Some(v) = due_date {
                map.insert("dueDate".to_string(), Value::String(v));
            }
            if let Some(v) = billing_cycle {
                map.insert("billingCycle".to_string(), Value::String(v));
            }
            if let Some(v) = period_start {
                map.insert("periodStart".to_string(), Value::String(v));
            }
            if let Some(v) = period_end {
                map.insert("periodEnd".to_string(), Value::String(v));
            }
            map.insert("title".to_string(), Value::String(title));
            if title_customized != 0 {
                map.insert("titleCustomized".to_string(), Value::Bool(true));
            }
            if let Some(v) = status {
                map.insert("status".to_string(), Value::String(v));
            }
            if let Some(v) = paid_at {
                map.insert("paidAt".to_string(), Value::String(v));
            }
            if let Some(v) = po_number {
                map.insert("poNumber".to_string(), Value::String(v));
            }
            if let Some(v) = client_id {
                map.insert("clientId".to_string(), Value::String(v));
            }
            if let Some(raw_client) = client_snapshot_json {
                if let Ok(parsed_client) = serde_json::from_str::<Value>(&raw_client) {
                    map.insert("client".to_string(), parsed_client);
                }
            }
            if let Some(v) = currency_symbol {
                map.insert("currencySymbol".to_string(), Value::String(v));
            }
            if let Some(v) = discount_type {
                map.insert("discountType".to_string(), Value::String(v));
            }
            if let Some(v) = discount_value {
                if let Some(num) = serde_json::Number::from_f64(v) {
                    map.insert("discountValue".to_string(), Value::Number(num));
                }
            }
            if let Some(v) = tax_label {
                map.insert("taxLabel".to_string(), Value::String(v));
            }
            if let Some(v) = tax_rate {
                if let Some(num) = serde_json::Number::from_f64(v) {
                    map.insert("taxRate".to_string(), Value::Number(num));
                }
            }
            if let Some(v) = payment_instructions {
                if !v.is_empty() {
                    map.insert("paymentInstructions".to_string(), Value::String(v));
                }
            }
            if let Some(v) = notes {
                if !v.is_empty() {
                    map.insert("notes".to_string(), Value::String(v));
                }
            }
            let tasks_val =
                serde_json::from_str::<Value>(&tasks_json).unwrap_or_else(|_| Value::Array(vec![]));
            map.insert("tasks".to_string(), tasks_val);

            Ok(Value::Object(map))
        })
        .map_err(|e| e.to_string())?;

    let mut out = Vec::new();
    for item in rows {
        out.push(item.map_err(|e| e.to_string())?);
    }
    Ok(out)
}

pub fn read_all_clients(conn: &Connection) -> Result<Vec<Value>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT
                id, name, code, contact_name, email, phone, address, tax_id,
                default_currency_symbol, default_billing_cycle, default_payment_terms_days, notes
             FROM clients
             ORDER BY sort_order ASC, name COLLATE NOCASE ASC",
        )
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map([], |row| {
            let mut map = Map::new();
            let id: String = row.get(0)?;
            let name: String = row.get(1)?;
            let code: Option<String> = row.get(2)?;
            let contact_name: Option<String> = row.get(3)?;
            let email: Option<String> = row.get(4)?;
            let phone: Option<String> = row.get(5)?;
            let address: Option<String> = row.get(6)?;
            let tax_id: Option<String> = row.get(7)?;
            let default_currency_symbol: Option<String> = row.get(8)?;
            let default_billing_cycle: Option<String> = row.get(9)?;
            let default_payment_terms_days: Option<i64> = row.get(10)?;
            let notes: Option<String> = row.get(11)?;

            map.insert("id".to_string(), Value::String(id));
            map.insert("name".to_string(), Value::String(name));
            if let Some(v) = code {
                map.insert("code".to_string(), Value::String(v));
            }
            if let Some(v) = contact_name {
                map.insert("contactName".to_string(), Value::String(v));
            }
            if let Some(v) = email {
                map.insert("email".to_string(), Value::String(v));
            }
            if let Some(v) = phone {
                map.insert("phone".to_string(), Value::String(v));
            }
            if let Some(v) = address {
                map.insert("address".to_string(), Value::String(v));
            }
            if let Some(v) = tax_id {
                map.insert("taxId".to_string(), Value::String(v));
            }
            if let Some(v) = default_currency_symbol {
                map.insert("defaultCurrencySymbol".to_string(), Value::String(v));
            }
            if let Some(v) = default_billing_cycle {
                map.insert("defaultBillingCycle".to_string(), Value::String(v));
            }
            if let Some(v) = default_payment_terms_days {
                map.insert("defaultPaymentTermsDays".to_string(), Value::from(v));
            }
            if let Some(v) = notes {
                map.insert("notes".to_string(), Value::String(v));
            }

            Ok(Value::Object(map))
        })
        .map_err(|e| e.to_string())?;

    let mut out = Vec::new();
    for item in rows {
        out.push(item.map_err(|e| e.to_string())?);
    }
    Ok(out)
}

pub fn read_workspace_prefs(conn: &Connection) -> Result<Map<String, Value>, String> {
    let mut workspace = Map::new();
    for (json_key, meta_key) in WORKSPACE_META_KEYS {
        if let Some(raw) = get_meta(conn, meta_key)? {
            if let Ok(parsed) = serde_json::from_str::<Value>(&raw) {
                workspace.insert((*json_key).to_string(), parsed);
            }
        }
    }
    let clients = read_all_clients(conn)?;
    workspace.insert("clients".to_string(), Value::Array(clients));
    Ok(workspace)
}

pub fn write_workspace_prefs_conn(conn: &mut Connection, workspace: &Map<String, Value>) -> Result<(), String> {
    let tx = conn.transaction().map_err(|e| e.to_string())?;

    for (json_key, meta_key) in WORKSPACE_META_KEYS {
        if let Some(val) = workspace.get(*json_key) {
            let serialized = serde_json::to_string(val).map_err(|e| e.to_string())?;
            set_meta(&tx, meta_key, &serialized)?;
        }
    }

    if let Some(Value::Array(clients)) = workspace.get("clients") {
        tx.execute("DELETE FROM clients", [])
            .map_err(|e| e.to_string())?;
        for (idx, client) in clients.iter().enumerate() {
            upsert_client_conn(&tx, client, idx as i64)?;
        }
    }

    tx.commit().map_err(|e| e.to_string())?;
    Ok(())
}

/// Merge-safe workspace preference writer for JSON backup imports:
/// upserts imported clients without wiping unrelated existing clients.
pub fn merge_workspace_prefs_conn(
    conn: &mut Connection,
    workspace: &Map<String, Value>,
) -> Result<(), String> {
    let tx = conn.transaction().map_err(|e| e.to_string())?;

    for (json_key, meta_key) in WORKSPACE_META_KEYS {
        if let Some(val) = workspace.get(*json_key) {
            if val.is_null() {
                continue;
            }
            let serialized = serde_json::to_string(val).map_err(|e| e.to_string())?;
            set_meta(&tx, meta_key, &serialized)?;
        }
    }

    if let Some(Value::Array(clients)) = workspace.get("clients") {
        let base_order: i64 = tx
            .query_row(
                "SELECT COALESCE(MAX(sort_order), -1) + 1 FROM clients",
                [],
                |r| r.get(0),
            )
            .unwrap_or(0);
        for (idx, client) in clients.iter().enumerate() {
            upsert_client_conn(&tx, client, base_order + idx as i64)?;
        }
    }

    tx.commit().map_err(|e| e.to_string())?;
    Ok(())
}

pub struct MigrationReport {
    pub migrated_bill_count: usize,
    pub backup_dir: Option<String>,
}

/// Zero-risk automatic migration:
/// 1. Imports any legacy `*.json` bill files in `storage_dir` into `workbills.db` (if not already migrated).
/// 2. Seeds missing workspace business settings from `%APPDATA%\WorkBills\settings.json`.
/// 3. Moves migrated legacy JSON bill files into `<storage_dir>/legacy-json-backup/` after commit succeeds.
pub fn ensure_migrated(
    conn: &mut Connection,
    storage_dir: &Path,
    legacy_settings: Option<&Value>,
) -> Result<MigrationReport, String> {
    let mut migrated_bill_count = 0usize;
    let mut backup_dir_out: Option<String> = None;

    // Seed workspace preferences from legacy settings.json if DB doesn't have them yet
    if let Some(Value::Object(settings_obj)) = legacy_settings {
        let seeded = get_meta(conn, "legacy_settings_seeded")?.as_deref() == Some("1");
        if !seeded {
            let tx = conn.transaction().map_err(|e| e.to_string())?;
            for (json_key, meta_key) in WORKSPACE_META_KEYS {
                if get_meta(&tx, meta_key)?.is_none() {
                    if let Some(val) = settings_obj.get(*json_key) {
                        if let Ok(serialized) = serde_json::to_string(val) {
                            set_meta(&tx, meta_key, &serialized)?;
                        }
                    }
                }
            }
            let existing_clients: i64 = tx
                .query_row("SELECT COUNT(*) FROM clients", [], |r| r.get(0))
                .unwrap_or(0);
            if existing_clients == 0 {
                if let Some(Value::Array(clients)) = settings_obj.get("clients") {
                    for (idx, client) in clients.iter().enumerate() {
                        let _ = upsert_client_conn(&tx, client, idx as i64);
                    }
                }
            }
            set_meta(&tx, "legacy_settings_seeded", "1")?;
            tx.commit().map_err(|e| e.to_string())?;
        }
    }

    // Migrate legacy bill-*.json files from storage_dir into SQLite
    let bills_migrated = get_meta(conn, "legacy_json_migrated")?.as_deref() == Some("1");
    if !bills_migrated && storage_dir.exists() {
        let mut legacy_bill_files: Vec<(PathBuf, Value)> = Vec::new();
        if let Ok(entries) = fs::read_dir(storage_dir) {
            for entry in entries.flatten() {
                let path = entry.path();
                if !path.is_file() {
                    continue;
                }
                if path.extension().and_then(|s| s.to_str()) != Some("json") {
                    continue;
                }
                let file_name = path
                    .file_name()
                    .and_then(|s| s.to_str())
                    .unwrap_or("")
                    .to_ascii_lowercase();
                if file_name == "settings.json" || file_name.starts_with("workbills-backup") {
                    continue;
                }
                if let Ok(raw) = fs::read_to_string(&path) {
                    if let Ok(val) = serde_json::from_str::<Value>(&raw) {
                        let is_bill = val.get("id").and_then(|v| v.as_str()).is_some()
                            && val.get("date").and_then(|v| v.as_str()).is_some();
                        if is_bill {
                            legacy_bill_files.push((path, val));
                        }
                    }
                }
            }
        }

        let tx = conn.transaction().map_err(|e| e.to_string())?;
        for (_, bill_val) in &legacy_bill_files {
            upsert_bill_conn(&tx, bill_val, true)?;
            migrated_bill_count += 1;
        }
        set_meta(&tx, "legacy_json_migrated", "1")?;
        tx.commit().map_err(|e| e.to_string())?;

        // Safely archive migrated JSON files into legacy-json-backup/ (copy-first fallback)
        if !legacy_bill_files.is_empty() {
            let backup_dir = storage_dir.join("legacy-json-backup");
            if fs::create_dir_all(&backup_dir).is_ok() {
                for (src, _) in legacy_bill_files {
                    if let Some(name) = src.file_name() {
                        let dst = backup_dir.join(name);
                        if !dst.exists()
                            && fs::rename(&src, &dst).is_err()
                            && fs::copy(&src, &dst).is_ok()
                        {
                            let _ = fs::remove_file(&src);
                        }
                    }
                }
                backup_dir_out = Some(backup_dir.to_string_lossy().to_string());
            }
        }
    }

    Ok(MigrationReport {
        migrated_bill_count,
        backup_dir: backup_dir_out,
    })
}

pub fn load_workspace_bundle(
    storage_dir: &Path,
    legacy_settings: Option<&Value>,
) -> Result<Value, String> {
    let mut conn = open_db(storage_dir)?;
    let report = ensure_migrated(&mut conn, storage_dir, legacy_settings)?;
    let workspace = read_workspace_prefs(&conn)?;
    let history = read_all_bills(&conn)?;
    drop(conn);

    let db_path = db_file_path(storage_dir);
    let db_size_bytes = fs::metadata(&db_path).map(|m| m.len()).unwrap_or(0);

    Ok(json!({
        "dbPath": db_path.to_string_lossy().to_string(),
        "dbSizeBytes": db_size_bytes,
        "migratedBillCount": report.migrated_bill_count,
        "backupDir": report.backup_dir,
        "workspace": Value::Object(workspace),
        "history": Value::Array(history),
    }))
}

pub fn delete_bill_by_id(storage_dir: &Path, bill_id: &str) -> Result<bool, String> {
    let conn = open_db(storage_dir)?;
    let affected = conn
        .execute("DELETE FROM bills WHERE id = ?1", params![bill_id])
        .map_err(|e| e.to_string())?;
    Ok(affected > 0)
}

pub fn export_backup_json(storage_dir: &Path) -> Result<String, String> {
    let conn = open_db(storage_dir)?;
    let workspace = read_workspace_prefs(&conn)?;
    let bills = read_all_bills(&conn)?;
    let payload = json!({
        "format": "workbills-backup",
        "version": 1,
        "exportedAt": now_iso_stamp(),
        "workspace": Value::Object(workspace),
        "bills": Value::Array(bills),
    });
    serde_json::to_string_pretty(&payload).map_err(|e| e.to_string())
}

pub fn import_backup_json(storage_dir: &Path, raw_json: &str) -> Result<Value, String> {
    let parsed: Value =
        serde_json::from_str(raw_json).map_err(|e| format!("Invalid JSON file: {}", e))?;
    let mut conn = open_db(storage_dir)?;

    let mut imported_bills = 0usize;
    let mut imported_workspace = false;

    if let Some(obj) = parsed.as_object() {
        // Case 1: Full WorkBills backup bundle
        if obj.get("format").and_then(|v| v.as_str()) == Some("workbills-backup")
            || obj.get("bills").and_then(|v| v.as_array()).is_some()
        {
            if let Some(Value::Object(ws)) = obj.get("workspace") {
                merge_workspace_prefs_conn(&mut conn, ws)?;
                imported_workspace = true;
            }
            if let Some(Value::Array(bills)) = obj.get("bills") {
                let tx = conn.transaction().map_err(|e| e.to_string())?;
                for bill in bills {
                    if bill.get("id").and_then(|v| v.as_str()).is_some() {
                        upsert_bill_conn(&tx, bill, false)?;
                        imported_bills += 1;
                    }
                }
                tx.commit().map_err(|e| e.to_string())?;
            }
        }
        // Case 2: Single legacy bill-*.json file
        else if obj.get("id").and_then(|v| v.as_str()).is_some()
            && obj.get("date").and_then(|v| v.as_str()).is_some()
        {
            upsert_bill_conn(&conn, &parsed, false)?;
            imported_bills = 1;
        } else {
            return Err("Unrecognized JSON backup structure".to_string());
        }
    } else if let Value::Array(arr) = parsed {
        // Case 3: Array of bills
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        for bill in arr {
            if bill.get("id").and_then(|v| v.as_str()).is_some() {
                upsert_bill_conn(&tx, &bill, false)?;
                imported_bills += 1;
            }
        }
        tx.commit().map_err(|e| e.to_string())?;
    } else {
        return Err("Unrecognized JSON backup format".to_string());
    }

    Ok(json!({
        "importedBills": imported_bills,
        "importedWorkspace": imported_workspace,
    }))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_test_dir(tag: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "workbills-rust-test-{}-{}",
            tag,
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0)
        ));
        let _ = fs::create_dir_all(&dir);
        dir
    }

    #[test]
    fn migrates_legacy_json_and_uses_delete_journal_mode() {
        let dir = temp_test_dir("migrate");
        let legacy_bill = json!({
            "id": "legacy-1",
            "invoiceNumber": "INV-2026-0001",
            "date": "2026-01-25T12:00:00.000Z",
            "title": "Work Bill - January 25, 2026",
            "tasks": []
        });
        fs::write(
            dir.join("bill-2026-01-25-legacy.json"),
            serde_json::to_string(&legacy_bill).unwrap(),
        )
        .unwrap();

        let legacy_settings = json!({
            "currencySymbol": "$",
            "clients": [{ "id": "cli-1", "name": "Daniel Jeong", "code": "DJ" }]
        });

        let bundle = load_workspace_bundle(&dir, Some(&legacy_settings)).unwrap();
        assert_eq!(bundle["migratedBillCount"].as_u64(), Some(1));
        assert_eq!(bundle["history"].as_array().unwrap().len(), 1);
        assert_eq!(bundle["workspace"]["clients"].as_array().unwrap().len(), 1);
        assert!(dir.join("legacy-json-backup").join("bill-2026-01-25-legacy.json").exists());
        assert!(!dir.join("workbills.db-wal").exists());

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn import_backup_merges_clients_without_wiping_existing() {
        let dir = temp_test_dir("merge");
        {
            let mut conn = open_db(&dir).unwrap();
            let ws = json!({
                "currencySymbol": "$",
                "clients": [{ "id": "cli-existing", "name": "Existing Client", "code": "EX" }]
            });
            write_workspace_prefs_conn(&mut conn, ws.as_object().unwrap()).unwrap();
        }

        let partial_backup = json!({
            "format": "workbills-backup",
            "version": 1,
            "workspace": {
                "clients": []
            },
            "bills": [{
                "id": "b-imported",
                "invoiceNumber": "INV-2026-0099",
                "date": "2026-12-08T12:00:00.000Z",
                "title": "Invoice INV-2026-0099",
                "tasks": []
            }]
        });

        let res = import_backup_json(&dir, &serde_json::to_string(&partial_backup).unwrap()).unwrap();
        assert_eq!(res["importedBills"].as_u64(), Some(1));

        let bundle = load_workspace_bundle(&dir, None).unwrap();
        let clients = bundle["workspace"]["clients"].as_array().unwrap();
        assert_eq!(clients.len(), 1);
        assert_eq!(clients[0]["id"].as_str(), Some("cli-existing"));
        assert_eq!(bundle["history"].as_array().unwrap().len(), 1);

        let _ = fs::remove_dir_all(&dir);
    }
}
