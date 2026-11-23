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
  `CREATE TABLE presentations (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    document TEXT NOT NULL CHECK (json_valid(document)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  ) STRICT;
  CREATE INDEX presentations_recent ON presentations(updated_at DESC, id);`,
  `CREATE TABLE songs (
    id TEXT PRIMARY KEY,
    document TEXT NOT NULL CHECK (json_valid(document)),
    updated_at TEXT NOT NULL,
    used_at TEXT
  ) STRICT;
  CREATE INDEX songs_recent ON songs(updated_at DESC, id);
  CREATE TABLE services (
    id TEXT PRIMARY KEY,
    service_date TEXT NOT NULL,
    document TEXT NOT NULL CHECK (json_valid(document))
  ) STRICT;
  CREATE INDEX services_date ON services(service_date, id);`,
  `CREATE TABLE motion_presets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    document TEXT NOT NULL CHECK (json_valid(document))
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
