import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

export const DB_FILE_NAME = "workbills.db";

const WORKSPACE_META_KEYS = [
  ["currencySymbol", "currency_symbol"],
  ["defaultClientId", "default_client_id"],
  ["billingSchedule", "billing_schedule"],
  ["senderProfile", "sender_profile"],
  ["invoiceNumbering", "invoice_numbering"],
  ["invoiceDefaults", "invoice_defaults"],
  ["exportOptions", "export_options"],
  ["taskTemplates", "task_templates"],
];

function nowStamp() {
  return String(Math.floor(Date.now() / 1000));
}

export function dbFilePath(storageDir) {
  return path.join(storageDir, DB_FILE_NAME);
}

export function openDb(storageDir) {
  if (!fs.existsSync(storageDir)) {
    fs.mkdirSync(storageDir, { recursive: true });
  }
  const dbPath = dbFilePath(storageDir);
  const db = new DatabaseSync(dbPath);

  // Single-file cloud-sync-safe configuration matching Rust backend exactly
  db.exec(`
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
  `);

  db.prepare(
    "INSERT OR IGNORE INTO workspace_meta (key, value) VALUES ('schema_version', '1')"
  ).run();

  return db;
}

function getMeta(db, key) {
  const row = db
    .prepare("SELECT value FROM workspace_meta WHERE key = ?")
    .get(key);
  return row ? row.value : null;
}

function setMeta(db, key, value) {
  db.prepare(
    `INSERT INTO workspace_meta (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(key, value);
}

function optStr(obj, key) {
  const val = obj?.[key];
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function upsertClientConn(db, client, sortOrder) {
  if (!client || typeof client !== "object" || !optStr(client, "id")) {
    throw new Error("Invalid client object");
  }
  const terms =
    typeof client.defaultPaymentTermsDays === "number" &&
    Number.isFinite(client.defaultPaymentTermsDays)
      ? Math.round(client.defaultPaymentTermsDays)
      : null;

  db.prepare(
    `INSERT INTO clients (
      id, name, code, contact_name, email, phone, address, tax_id,
      default_currency_symbol, default_billing_cycle, default_payment_terms_days,
      notes, sort_order, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
      updated_at = excluded.updated_at`
  ).run(
    optStr(client, "id"),
    optStr(client, "name") || "Unnamed Client",
    optStr(client, "code"),
    optStr(client, "contactName"),
    optStr(client, "email"),
    optStr(client, "phone"),
    optStr(client, "address"),
    optStr(client, "taxId"),
    optStr(client, "defaultCurrencySymbol"),
    optStr(client, "defaultBillingCycle"),
    terms,
    optStr(client, "notes"),
    sortOrder,
    nowStamp()
  );
}

export function upsertBillConn(db, bill, ignoreIfExists = false) {
  if (!bill || typeof bill !== "object" || !optStr(bill, "id")) {
    throw new Error("Bill missing id");
  }
  const id = optStr(bill, "id");
  const date = optStr(bill, "date") || "1970-01-01T12:00:00.000Z";
  const title = typeof bill.title === "string" ? bill.title : "Untitled Bill";
  const titleCustomized = bill.titleCustomized ? 1 : 0;
  const status = optStr(bill, "status") || "draft";
  const clientSnapshotJson =
    bill.client && typeof bill.client === "object"
      ? JSON.stringify(bill.client)
      : null;
  const tasksJson = Array.isArray(bill.tasks)
    ? JSON.stringify(bill.tasks)
    : "[]";
  const discountValue =
    typeof bill.discountValue === "number" && Number.isFinite(bill.discountValue)
      ? bill.discountValue
      : null;
  const taxRate =
    typeof bill.taxRate === "number" && Number.isFinite(bill.taxRate)
      ? bill.taxRate
      : null;

  const sql = ignoreIfExists
    ? `INSERT OR IGNORE INTO bills (
        id, invoice_number, date, due_date, billing_cycle, period_start, period_end,
        title, title_customized, status, paid_at, po_number, client_id,
        client_snapshot_json, currency_symbol, discount_type, discount_value,
        tax_label, tax_rate, payment_instructions, notes, tasks_json, raw_extra_json, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    : `INSERT INTO bills (
        id, invoice_number, date, due_date, billing_cycle, period_start, period_end,
        title, title_customized, status, paid_at, po_number, client_id,
        client_snapshot_json, currency_symbol, discount_type, discount_value,
        tax_label, tax_rate, payment_instructions, notes, tasks_json, raw_extra_json, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
        updated_at = excluded.updated_at`;

  db.prepare(sql).run(
    id,
    optStr(bill, "invoiceNumber"),
    date,
    optStr(bill, "dueDate"),
    optStr(bill, "billingCycle"),
    optStr(bill, "periodStart"),
    optStr(bill, "periodEnd"),
    title,
    titleCustomized,
    status,
    optStr(bill, "paidAt"),
    optStr(bill, "poNumber"),
    optStr(bill, "clientId"),
    clientSnapshotJson,
    optStr(bill, "currencySymbol"),
    optStr(bill, "discountType"),
    discountValue,
    optStr(bill, "taxLabel"),
    taxRate,
    typeof bill.paymentInstructions === "string" ? bill.paymentInstructions : null,
    typeof bill.notes === "string" ? bill.notes : null,
    tasksJson,
    null,
    nowStamp()
  );
}

export function readAllBills(db) {
  const rows = db
    .prepare(
      `SELECT
        id, invoice_number, date, due_date, billing_cycle, period_start, period_end,
        title, title_customized, status, paid_at, po_number, client_id,
        client_snapshot_json, currency_symbol, discount_type, discount_value,
        tax_label, tax_rate, payment_instructions, notes, tasks_json
       FROM bills
       ORDER BY date DESC, updated_at DESC`
    )
    .all();

  return rows.map((row) => {
    const bill = {
      id: row.id,
      date: row.date,
      title: row.title,
      tasks: [],
    };
    if (row.invoice_number) bill.invoiceNumber = row.invoice_number;
    if (row.due_date) bill.dueDate = row.due_date;
    if (row.billing_cycle) bill.billingCycle = row.billing_cycle;
    if (row.period_start) bill.periodStart = row.period_start;
    if (row.period_end) bill.periodEnd = row.period_end;
    if (row.title_customized) bill.titleCustomized = true;
    if (row.status) bill.status = row.status;
    if (row.paid_at) bill.paidAt = row.paid_at;
    if (row.po_number) bill.poNumber = row.po_number;
    if (row.client_id) bill.clientId = row.client_id;
    if (row.client_snapshot_json) {
      try {
        bill.client = JSON.parse(row.client_snapshot_json);
      } catch {
        // ignore malformed snapshot
      }
    }
    if (row.currency_symbol) bill.currencySymbol = row.currency_symbol;
    if (row.discount_type) bill.discountType = row.discount_type;
    if (typeof row.discount_value === "number") bill.discountValue = row.discount_value;
    if (row.tax_label) bill.taxLabel = row.tax_label;
    if (typeof row.tax_rate === "number") bill.taxRate = row.tax_rate;
    if (row.payment_instructions) bill.paymentInstructions = row.payment_instructions;
    if (row.notes) bill.notes = row.notes;
    try {
      const parsedTasks = JSON.parse(row.tasks_json || "[]");
      bill.tasks = Array.isArray(parsedTasks) ? parsedTasks : [];
    } catch {
      bill.tasks = [];
    }
    return bill;
  });
}

export function readAllClients(db) {
  const rows = db
    .prepare(
      `SELECT
        id, name, code, contact_name, email, phone, address, tax_id,
        default_currency_symbol, default_billing_cycle, default_payment_terms_days, notes
       FROM clients
       ORDER BY sort_order ASC, name COLLATE NOCASE ASC`
    )
    .all();

  return rows.map((row) => {
    const client = {
      id: row.id,
      name: row.name,
    };
    if (row.code) client.code = row.code;
    if (row.contact_name) client.contactName = row.contact_name;
    if (row.email) client.email = row.email;
    if (row.phone) client.phone = row.phone;
    if (row.address) client.address = row.address;
    if (row.tax_id) client.taxId = row.tax_id;
    if (row.default_currency_symbol) {
      client.defaultCurrencySymbol = row.default_currency_symbol;
    }
    if (row.default_billing_cycle) {
      client.defaultBillingCycle = row.default_billing_cycle;
    }
    if (typeof row.default_payment_terms_days === "number") {
      client.defaultPaymentTermsDays = row.default_payment_terms_days;
    }
    if (row.notes) client.notes = row.notes;
    return client;
  });
}

export function readWorkspacePrefs(db) {
  const workspace = {};
  for (const [jsonKey, metaKey] of WORKSPACE_META_KEYS) {
    const raw = getMeta(db, metaKey);
    if (raw !== null) {
      try {
        workspace[jsonKey] = JSON.parse(raw);
      } catch {
        // ignore
      }
    }
  }
  workspace.clients = readAllClients(db);
  return workspace;
}

export function writeWorkspacePrefsConn(db, workspace) {
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const [jsonKey, metaKey] of WORKSPACE_META_KEYS) {
      if (workspace && Object.prototype.hasOwnProperty.call(workspace, jsonKey)) {
        const val = workspace[jsonKey];
        if (val !== undefined) {
          setMeta(db, metaKey, JSON.stringify(val));
        }
      }
    }
    if (Array.isArray(workspace?.clients)) {
      db.prepare("DELETE FROM clients").run();
      workspace.clients.forEach((client, idx) => {
        upsertClientConn(db, client, idx);
      });
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function mergeWorkspacePrefsConn(db, workspace) {
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const [jsonKey, metaKey] of WORKSPACE_META_KEYS) {
      if (workspace && Object.prototype.hasOwnProperty.call(workspace, jsonKey)) {
        const val = workspace[jsonKey];
        if (val !== undefined && val !== null) {
          setMeta(db, metaKey, JSON.stringify(val));
        }
      }
    }
    if (Array.isArray(workspace?.clients) && workspace.clients.length > 0) {
      const row = db
        .prepare("SELECT COALESCE(MAX(sort_order), -1) + 1 AS nextOrder FROM clients")
        .get();
      const baseOrder = Number(row?.nextOrder) || 0;
      workspace.clients.forEach((client, idx) => {
        upsertClientConn(db, client, baseOrder + idx);
      });
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function ensureMigrated(db, storageDir, legacySettings = null) {
  let migratedBillCount = 0;
  let backupDir = null;

  if (legacySettings && typeof legacySettings === "object") {
    const seeded = getMeta(db, "legacy_settings_seeded") === "1";
    if (!seeded) {
      db.exec("BEGIN IMMEDIATE");
      try {
        for (const [jsonKey, metaKey] of WORKSPACE_META_KEYS) {
          if (
            getMeta(db, metaKey) === null &&
            Object.prototype.hasOwnProperty.call(legacySettings, jsonKey) &&
            legacySettings[jsonKey] !== undefined
          ) {
            setMeta(db, metaKey, JSON.stringify(legacySettings[jsonKey]));
          }
        }
        const countRow = db
          .prepare("SELECT COUNT(*) as cnt FROM clients")
          .get();
        if ((countRow?.cnt || 0) === 0 && Array.isArray(legacySettings.clients)) {
          legacySettings.clients.forEach((client, idx) => {
            try {
              upsertClientConn(db, client, idx);
            } catch {
              // skip malformed legacy client
            }
          });
        }
        setMeta(db, "legacy_settings_seeded", "1");
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
    }
  }

  const billsMigrated = getMeta(db, "legacy_json_migrated") === "1";
  if (!billsMigrated && fs.existsSync(storageDir)) {
    const files = fs.readdirSync(storageDir).filter((f) => f.endsWith(".json"));
    const legacyBillFiles = [];

    for (const file of files) {
      const lower = file.toLowerCase();
      if (lower === "settings.json" || lower.startsWith("workbills-backup")) {
        continue;
      }
      const fullPath = path.join(storageDir, file);
      try {
        if (!fs.statSync(fullPath).isFile()) continue;
        const parsed = JSON.parse(fs.readFileSync(fullPath, "utf8"));
        if (
          parsed &&
          typeof parsed.id === "string" &&
          typeof parsed.date === "string"
        ) {
          legacyBillFiles.push({ fullPath, file, parsed });
        }
      } catch {
        // ignore non-bill json
      }
    }

    db.exec("BEGIN IMMEDIATE");
    try {
      for (const item of legacyBillFiles) {
        upsertBillConn(db, item.parsed, true);
        migratedBillCount += 1;
      }
      setMeta(db, "legacy_json_migrated", "1");
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    if (legacyBillFiles.length > 0) {
      const destDir = path.join(storageDir, "legacy-json-backup");
      try {
        fs.mkdirSync(destDir, { recursive: true });
        for (const item of legacyBillFiles) {
          const dst = path.join(destDir, item.file);
          if (!fs.existsSync(dst)) {
            try {
              fs.renameSync(item.fullPath, dst);
            } catch {
              fs.copyFileSync(item.fullPath, dst);
              fs.unlinkSync(item.fullPath);
            }
          }
        }
        backupDir = destDir;
      } catch {
        // Leave originals untouched if archival fails
      }
    }
  }

  return { migratedBillCount, backupDir };
}

export function loadWorkspaceBundle(storageDir, legacySettings = null) {
  const db = openDb(storageDir);
  try {
    const report = ensureMigrated(db, storageDir, legacySettings);
    const workspace = readWorkspacePrefs(db);
    const history = readAllBills(db);
    db.close();

    const dbPath = dbFilePath(storageDir);
    const dbSizeBytes = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;

    return {
      dbPath,
      dbSizeBytes,
      migratedBillCount: report.migratedBillCount,
      backupDir: report.backupDir,
      workspace,
      history,
    };
  } catch (err) {
    try {
      db.close();
    } catch {
      // ignore
    }
    throw err;
  }
}

export function deleteBillById(storageDir, billId) {
  const db = openDb(storageDir);
  try {
    const res = db.prepare("DELETE FROM bills WHERE id = ?").run(billId);
    return (res.changes || 0) > 0;
  } finally {
    db.close();
  }
}

export function exportBackupJson(storageDir) {
  const db = openDb(storageDir);
  try {
    const workspace = readWorkspacePrefs(db);
    const bills = readAllBills(db);
    return JSON.stringify(
      {
        format: "workbills-backup",
        version: 1,
        exportedAt: nowStamp(),
        workspace,
        bills,
      },
      null,
      2
    );
  } finally {
    db.close();
  }
}

export function importBackupJson(storageDir, rawJson) {
  let parsed;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    throw new Error(`Invalid JSON file: ${err.message}`);
  }

  const db = openDb(storageDir);
  let importedBills = 0;
  let importedWorkspace = false;

  try {
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      if (parsed.format === "workbills-backup" || Array.isArray(parsed.bills)) {
        if (parsed.workspace && typeof parsed.workspace === "object") {
          mergeWorkspacePrefsConn(db, parsed.workspace);
          importedWorkspace = true;
        }
        if (Array.isArray(parsed.bills)) {
          db.exec("BEGIN IMMEDIATE");
          try {
            for (const bill of parsed.bills) {
              if (bill && typeof bill.id === "string") {
                upsertBillConn(db, bill, false);
                importedBills += 1;
              }
            }
            db.exec("COMMIT");
          } catch (err) {
            db.exec("ROLLBACK");
            throw err;
          }
        }
      } else if (typeof parsed.id === "string" && typeof parsed.date === "string") {
        upsertBillConn(db, parsed, false);
        importedBills = 1;
      } else {
        throw new Error("Unrecognized JSON backup structure");
      }
    } else if (Array.isArray(parsed)) {
      db.exec("BEGIN IMMEDIATE");
      try {
        for (const bill of parsed) {
          if (bill && typeof bill.id === "string") {
            upsertBillConn(db, bill, false);
            importedBills += 1;
          }
        }
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
    } else {
      throw new Error("Unrecognized JSON backup format");
    }

    return { importedBills, importedWorkspace };
  } finally {
    db.close();
  }
}
