const assert = require("node:assert/strict");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { test } = require("node:test");
const { openDatabase, schemaVersion } = require("../electron/main/database");
const { registerPreferencesHandlers } = require("../electron/main/preferences");

function databasePath(t) {
  const directory = mkdtempSync(join(tmpdir(), "vncs-preferences-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return join(directory, "test.sqlite");
}

function handlers(getDatabase) {
  const channels = new Map();
  registerPreferencesHandlers({
    handle: (name, handler) => channels.set(name, handler),
  }, (event) => event.operator === true, getDatabase);
  return {
    get: channels.get("preferences:dashboard:get"),
    update: channels.get("preferences:dashboard:update"),
  };
}

test("saves a validated preference and reads it after reconnecting", (t) => {
  const path = databasePath(t);
  const operator = { operator: true };
  let db = openDatabase(path);
  const { get, update } = handlers(() => db);
  try {
    assert.deepEqual(get(operator), { ok: true, value: { showRecentActivity: true } });
    assert.deepEqual(update(operator, { showRecentActivity: false }),
      { ok: true, value: { showRecentActivity: false } });
  } finally {
    db.close();
  }

  db = openDatabase(path);
  try {
    assert.equal(db.prepare("PRAGMA user_version").get().user_version, schemaVersion);
    assert.deepEqual(get(operator), { ok: true, value: { showRecentActivity: false } });
  } finally {
    db.close();
  }
});

test("rejects an unauthorized sender and malformed payloads before storage", () => {
  const { get, update } = handlers(() => assert.fail("storage accessed"));
  const operator = { operator: true };
  assert.deepEqual(get({}), { ok: false, code: "FORBIDDEN" });
  assert.deepEqual(update({}, { showRecentActivity: true }), { ok: false, code: "FORBIDDEN" });
  assert.deepEqual(get(operator, true), { ok: false, code: "INVALID_ARGUMENT" });
  for (const value of [null, true, {}, { showRecentActivity: "false" }, { showRecentActivity: true, extra: 1 }]) {
    assert.deepEqual(update(operator, value), { ok: false, code: "INVALID_ARGUMENT" });
  }
  assert.deepEqual(update(operator, { showRecentActivity: true }, true),
    { ok: false, code: "INVALID_ARGUMENT" });
});

test("reports storage failure without exposing the underlying error", (t) => {
  const log = t.mock.method(console, "error", () => {});
  const { get } = handlers(() => { throw new Error("database path"); });
  assert.deepEqual(get({ operator: true }), { ok: false, code: "STORAGE_UNAVAILABLE" });
  assert.equal(log.mock.callCount(), 1);
});

test("preserves the schema and version when a migration cannot run", (t) => {
  const path = databasePath(t);
  let db = new DatabaseSync(path);
  db.exec("CREATE TABLE preferences (legacy TEXT); INSERT INTO preferences VALUES ('keep');");
  db.close();
  assert.throws(() => openDatabase(path), /already exists/);

  db = new DatabaseSync(path);
  try {
    assert.equal(db.prepare("PRAGMA user_version").get().user_version, 0);
    assert.equal(db.prepare("SELECT legacy FROM preferences").get().legacy, "keep");
    db.exec("PRAGMA user_version = 99");
  } finally {
    db.close();
  }
  assert.throws(() => openDatabase(path), /incompatível/);
});

test("rolls back schema and version together when commit is blocked", (t) => {
  const path = databasePath(t);
  const reader = new DatabaseSync(path);
  try {
    reader.exec("BEGIN");
    reader.prepare("SELECT name FROM sqlite_schema").all();
    assert.throws(() => openDatabase(path), /locked/);
    reader.exec("COMMIT");
    assert.equal(reader.prepare("PRAGMA user_version").get().user_version, 0);
    assert.equal(reader.prepare("SELECT name FROM sqlite_schema WHERE name = 'preferences'").get(), undefined);
  } finally {
    reader.close();
  }
  openDatabase(path).close();
});
