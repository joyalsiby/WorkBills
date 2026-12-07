import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  deleteBillById,
  exportBackupJson,
  importBackupJson,
  loadWorkspaceBundle,
  openDb,
  upsertBillConn,
  writeWorkspacePrefsConn,
} from "../local-backend/db.mjs";

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), `workbills-${prefix}-`));
}

test("migrates legacy bill JSONs into workbills.db using DELETE journal mode", () => {
  const dir = makeTempDir("migrate");
  try {
    fs.writeFileSync(
      path.join(dir, "bill-2026-01-25-legacy.json"),
      JSON.stringify({
        id: "legacy-1",
        invoiceNumber: "INV-2026-0001",
        date: "2026-01-25T12:00:00.000Z",
        title: "Work Bill - January 25, 2026",
        tasks: [
          {
            id: "t1",
            name: "Design",
            description: "<p>Homepage</p>",
            clickupLink: "",
            assets: [],
            costs: [{ id: "c1", label: "UI", unitCost: 75, quantity: 2, unit: "hrs" }],
          },
        ],
      })
    );

    const bundle = loadWorkspaceBundle(dir, {
      currencySymbol: "$",
      clients: [{ id: "cli-1", name: "Daniel Jeong", code: "DJ" }],
    });

    assert.equal(bundle.migratedBillCount, 1);
    assert.equal(bundle.history.length, 1);
    assert.equal(bundle.history[0].invoiceNumber, "INV-2026-0001");
    assert.equal(bundle.workspace.clients.length, 1);
    assert.equal(bundle.workspace.clients[0].name, "Daniel Jeong");
    assert.equal(
      fs.existsSync(path.join(dir, "legacy-json-backup", "bill-2026-01-25-legacy.json")),
      true
    );
    assert.equal(fs.existsSync(path.join(dir, "workbills.db-wal")), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("JSON backup export/import merges clients without wiping existing ones", () => {
  const srcDir = makeTempDir("src");
  const dstDir = makeTempDir("dst");
  try {
    const db = openDb(srcDir);
    writeWorkspacePrefsConn(db, {
      currencySymbol: "$",
      clients: [{ id: "cli-a", name: "Alpha Studio", code: "ALP" }],
    });
    upsertBillConn(db, {
      id: "bill-a",
      invoiceNumber: "INV-2026-0001",
      date: "2026-12-06T12:00:00.000Z",
      title: "Invoice INV-2026-0001 - Alpha Studio",
      status: "paid",
      tasks: [],
    });
    db.close();

    const dstDb = openDb(dstDir);
    writeWorkspacePrefsConn(dstDb, {
      currencySymbol: "$",
      clients: [{ id: "cli-existing", name: "Existing Co", code: "EX" }],
    });
    dstDb.close();

    const backupRaw = exportBackupJson(srcDir);
    const importRes = importBackupJson(dstDir, backupRaw);
    assert.equal(importRes.importedBills, 1);
    assert.equal(importRes.importedWorkspace, true);

    const bundle = loadWorkspaceBundle(dstDir);
    assert.equal(bundle.history.length, 1);
    const clientIds = bundle.workspace.clients.map((c) => c.id).sort();
    assert.deepEqual(clientIds, ["cli-a", "cli-existing"]);

    // Partial backup with empty clients must NOT wipe existing clients
    importBackupJson(
      dstDir,
      JSON.stringify({
        format: "workbills-backup",
        version: 1,
        workspace: { clients: [] },
        bills: [
          {
            id: "bill-b",
            invoiceNumber: "INV-2026-0002",
            date: "2026-12-13T12:00:00.000Z",
            title: "Invoice INV-2026-0002",
            tasks: [],
          },
        ],
      })
    );

    const afterPartial = loadWorkspaceBundle(dstDir);
    assert.equal(afterPartial.history.length, 2);
    assert.equal(afterPartial.workspace.clients.length, 2);

    assert.equal(deleteBillById(dstDir, "bill-b"), true);
    assert.equal(loadWorkspaceBundle(dstDir).history.length, 1);
  } finally {
    fs.rmSync(srcDir, { recursive: true, force: true });
    fs.rmSync(dstDir, { recursive: true, force: true });
  }
});
