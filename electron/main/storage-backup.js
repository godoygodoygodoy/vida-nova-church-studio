const { copyFileSync, existsSync, lstatSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } = require("node:fs");
const { basename, dirname, isAbsolute, join, relative, resolve, sep } = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { openDatabase, schemaVersion } = require("./database");
const { catalog, copyAsset, fileInfo, mediaPath, verifyFile } = require("./media-library");

const format = "br.com.vidanova.churchstudio.backup";
const databaseName = "studio.sqlite";
const manifestName = "manifest.json";

function inspectDatabase(path, expectedVersion = schemaVersion) {
  fileInfo(path);
  const db = new DatabaseSync(path, { readOnly: true, defensive: true });
  try {
    db.exec("PRAGMA trusted_schema = OFF");
    if (db.prepare("PRAGMA user_version").get().user_version !== expectedVersion ||
        db.prepare("PRAGMA integrity_check").all().some((record) => record.integrity_check !== "ok") ||
        db.prepare("PRAGMA foreign_key_check").get()) {
      throw new Error("Banco incompatível ou com falha de integridade.");
    }
    db.prepare("SELECT key, value FROM preferences LIMIT 0").all();
    return catalog(db);
  } finally {
    db.close();
  }
}

function createBackup(root, destination) {
  const requested = resolve(destination);
  const parent = realpathSync(dirname(requested));
  const target = join(parent, basename(requested));
  const fromProfile = relative(realpathSync(root), target);
  if (!fromProfile || (fromProfile !== ".." && !fromProfile.startsWith(`..${sep}`) && !isAbsolute(fromProfile))) {
    throw new Error("Escolha um destino de backup fora do perfil.");
  }
  if (existsSync(target)) throw new Error("O destino de backup já existe.");
  const staging = mkdtempSync(join(parent, ".vncs-backup-"));
  const snapshot = join(staging, databaseName);
  try {
    const db = openDatabase(join(root, databaseName));
    try {
      db.prepare("VACUUM INTO ?").run(snapshot);
    } finally {
      db.close();
    }
    const media = inspectDatabase(snapshot);
    for (const asset of media) {
      copyAsset(mediaPath(root, asset), mediaPath(staging, asset, true), asset);
    }
    const manifest = {
      format, version: 1, schemaVersion, createdAt: new Date().toISOString(),
      database: fileInfo(snapshot),
      media,
    };
    writeFileSync(join(staging, manifestName), JSON.stringify(manifest, null, 2), { flag: "wx" });
    renameSync(staging, target);
    return target;
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

function validateBackup(source) {
  const root = realpathSync(source);
  const manifestPath = join(root, manifestName);
  const stat = lstatSync(manifestPath);
  if (!stat.isFile()) throw new Error("Manifesto de backup inválido.");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (manifest?.format !== format || manifest.version !== 1 || !Number.isInteger(manifest.schemaVersion) ||
      manifest.schemaVersion < 2 || manifest.schemaVersion > schemaVersion ||
      !manifest.database || !Array.isArray(manifest.media)) {
    throw new Error("Formato ou versão de backup incompatível.");
  }
  const snapshot = join(root, databaseName);
  assertNoSidecars(snapshot);
  verifyFile(snapshot, manifest.database);
  const media = inspectDatabase(snapshot, manifest.schemaVersion);
  if (JSON.stringify(media) !== JSON.stringify(manifest.media)) throw new Error("Manifesto diverge do catálogo.");
  for (const asset of media) verifyFile(mediaPath(root, asset), asset);
  return { root, snapshot, database: manifest.database, media };
}

function assertNoSidecars(database) {
  for (const suffix of ["-wal", "-shm", "-journal"]) {
    if (existsSync(database + suffix)) throw new Error("O banco possui um jornal pendente. Abra e feche o Studio antes de prosseguir.");
  }
}

function restoreBackup(root, source, recoveryDestination) {
  const backup = validateBackup(source);
  const current = join(root, databaseName);
  const staging = mkdtempSync(join(root, ".restore-"));
  const staged = join(staging, databaseName);
  try {
    copyFileSync(backup.snapshot, staged);
    verifyFile(staged, backup.database);
    openDatabase(staged).close();
    let recovery = null;
    if (existsSync(current)) recovery = createBackup(root, recoveryDestination);
    assertNoSidecars(current);
    // Immutable media is added first so both the old and new catalog remain usable.
    for (const asset of backup.media) {
      copyAsset(mediaPath(backup.root, asset), mediaPath(root, asset, true), asset);
    }
    renameSync(staged, current);
    return { recovery, mediaCount: backup.media.length };
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

module.exports = { createBackup, restoreBackup, validateBackup };
