const assert = require("node:assert/strict");
const { mkdtempSync, mkdirSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { test } = require("node:test");
const { openDatabase } = require("../electron/main/database");
const { registerStorageHandlers } = require("../electron/main/storage-ipc");
const { validateBackup } = require("../electron/main/storage-backup");

test("storage IPC backs up, cancels restore and preserves the previous profile on confirmation", async () => {
  const workspace = mkdtempSync(join(tmpdir(), "vncs-operator-storage-"));
  const profile = join(workspace, "profile");
  mkdirSync(profile);
  const handlers = new Map();
  const selections = [];
  let answer = 0;
  let db;
  const getDatabase = () => db ??= openDatabase(join(profile, "studio.sqlite"));
  const closeDatabase = () => { db?.close(); db = undefined; };
  const value = () => getDatabase().prepare("SELECT value FROM preferences WHERE key='test'").get().value;
  registerStorageHandlers({
    ipcMain: { handle: (name, action) => handlers.set(name, action) },
    dialog: {
      showOpenDialog: async () => ({ canceled: false, filePaths: [selections.shift()] }),
      showMessageBox: async () => ({ response: answer }),
    },
    app: { getPath: () => profile },
    isOperator: (event) => event === "operator", getDatabase, closeDatabase, isLive: () => false,
  });
  const invoke = (action) => handlers.get(`storage:${action}`)("operator");
  try {
    getDatabase().prepare("INSERT INTO preferences VALUES ('test', 'true')").run();
    selections.push(workspace);
    const backup = await invoke("backup");
    assert.ok(backup.ok);
    getDatabase().prepare("UPDATE preferences SET value='false' WHERE key='test'").run();
    selections.push(backup.value.path, workspace);
    assert.deepEqual(await invoke("restore"), { ok: true, value: null });
    assert.equal(value(), "false");
    answer = 1;
    selections.push(backup.value.path, workspace);
    const restoration = await invoke("restore");
    assert.ok(restoration.ok);
    assert.equal(value(), "true");
    assert.ok(validateBackup(restoration.value.recovery));
    assert.deepEqual(await handlers.get("storage:restore")("output"), { ok: false, code: "FORBIDDEN" });
  } finally {
    closeDatabase();
  }
});
