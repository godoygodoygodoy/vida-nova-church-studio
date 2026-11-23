const assert = require("node:assert/strict");
const { mkdtempSync, mkdirSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { test } = require("node:test");
const { DatabaseSync } = require("node:sqlite");
const { openDatabase, schemaVersion } = require("../electron/main/database");
const { catalog } = require("../electron/main/media-library");
const { runStorageCommand } = require("../electron/main/storage-command");

test("migrates an existing profile and backs up and restores its catalog", (t) => {
  const workspace = mkdtempSync(join(tmpdir(), "vncs-storage-"));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  const profile = join(workspace, "profile");
  const restored = join(workspace, "restored");
  const backup = join(workspace, "backup");
  const recovery = join(workspace, "recovery");
  const dbPath = join(profile, "studio.sqlite");
  mkdirSync(profile);
  const previous = new DatabaseSync(dbPath);
  previous.exec(`CREATE TABLE preferences (key TEXT PRIMARY KEY, value TEXT NOT NULL CHECK (json_valid(value))) STRICT;
    INSERT INTO preferences VALUES ('dashboard.showRecentActivity', 'false'); PRAGMA user_version = 1;`);
  previous.close();

  const source = join(workspace, "sample.dat");
  writeFileSync(source, "original");
  const original = ["images", "videos", "backgrounds", "models", "other"].map((kind) =>
    runStorageCommand(profile, ["import", kind, source]));
  assert.equal(new Set(original.map((asset) => asset.id)).size, 5);
  assert.throws(() => runStorageCommand(profile, ["import", "../outside", source]), /Categoria/);
  assert.throws(() => runStorageCommand(profile, ["backup", join(profile, "invalid")]), /fora do perfil/);
  runStorageCommand(profile, ["backup", backup]);
  assert.deepEqual(runStorageCommand(profile, ["validate", backup]), { mediaCount: 5 });
  assert.throws(() => runStorageCommand(profile, ["backup", backup]), /já existe/);

  assert.deepEqual(runStorageCommand(restored, ["restore", backup, recovery]), { mediaCount: 5, recovery: null });
  writeFileSync(source, "new");
  const extra = runStorageCommand(restored, ["import", "other", source]);
  const result = runStorageCommand(restored, ["restore", backup, recovery]);
  assert.equal(result.recovery, recovery);
  assert.equal(runStorageCommand(restored, ["validate", recovery]).mediaCount, 6);

  const db = openDatabase(join(restored, "studio.sqlite"));
  try {
    assert.equal(db.prepare("PRAGMA user_version").get().user_version, schemaVersion);
    assert.equal(db.prepare("SELECT value FROM preferences").get().value, "false");
    assert.deepEqual(catalog(db).map((asset) => asset.id).sort(), original.map((asset) => asset.id).sort());
  } finally {
    db.close();
  }

  writeFileSync(join(backup, original[0].relative_path), "corrupted");
  assert.throws(() => runStorageCommand(restored, ["restore", backup, join(workspace, "unused")]), /divergente/);
  assert.equal(runStorageCommand(restored, ["validate", recovery]).mediaCount, 6);
  assert.ok(extra.id);
});
