const { DatabaseSync } = require("node:sqlite");

const migrations = [
  `CREATE TABLE preferences (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL CHECK (json_valid(value))
  ) STRICT;`,
  `CREATE TABLE media_assets (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('images', 'videos', 'backgrounds', 'models', 'other')),
    relative_path TEXT NOT NULL,
    original_name TEXT NOT NULL,
    sha256 TEXT NOT NULL,
    size INTEGER NOT NULL CHECK (size >= 0)
  ) STRICT;`,
];

function openDatabase(path) {
  const db = new DatabaseSync(path, { timeout: 500 });

  try {
    db.exec("BEGIN IMMEDIATE");
    const { user_version: version } = db.prepare("PRAGMA user_version").get();
    if (version < 0 || version > migrations.length) {
      throw new Error(`Versão de banco incompatível: ${version}`);
    }

    for (let index = version; index < migrations.length; index++) {
      db.exec(migrations[index]);
      db.exec(`PRAGMA user_version = ${index + 1}`);
    }

    db.exec("COMMIT");
    return db;
  } catch (error) {
    // Closing the connection rolls back any pending migration.
    db.close();
    throw error;
  }
}

module.exports = { openDatabase, schemaVersion: migrations.length };
