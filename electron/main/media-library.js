const { createHash, randomUUID } = require("node:crypto");
const { closeSync, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync, readSync, realpathSync, renameSync, rmSync } = require("node:fs");
const { basename, dirname, join } = require("node:path");

const kinds = new Set(["images", "videos", "backgrounds", "models", "other"]);

function directory(path) {
  mkdirSync(path, { recursive: true });
  if (!lstatSync(path).isDirectory()) throw new Error("Pasta de mídia inválida.");
}

function fileInfo(path) {
  const stat = lstatSync(path);
  if (!stat.isFile()) throw new Error("O recurso deve ser um arquivo regular.");
  const fd = openSync(path, "r");
  const hash = createHash("sha256");
  const buffer = Buffer.allocUnsafe(1024 * 1024);
  let size = 0;
  try {
    for (let length; (length = readSync(fd, buffer, 0, buffer.length, null)) > 0;) {
      hash.update(buffer.subarray(0, length));
      size += length;
    }
  } finally {
    closeSync(fd);
  }
  return { size, sha256: hash.digest("hex") };
}

function mediaPath(root, asset, create = false) {
  if (!kinds.has(asset.kind) || typeof asset.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(asset.sha256) ||
      asset.relative_path !== `media/${asset.kind}/${asset.sha256}`) {
    throw new Error("Referência de mídia inválida.");
  }
  const media = join(root, "media");
  const category = join(media, asset.kind);
  for (const path of [media, category]) {
    if (create) directory(path);
    else if (!lstatSync(path).isDirectory()) throw new Error("Pasta de mídia inválida.");
  }
  return join(category, asset.sha256);
}

function verifyFile(path, expected) {
  const actual = fileInfo(path);
  if (actual.size !== expected.size || actual.sha256 !== expected.sha256) {
    throw new Error("Arquivo divergente do catálogo ou manifesto.");
  }
}

function copyAsset(source, target, asset) {
  if (existsSync(target)) {
    verifyFile(target, asset);
    return;
  }
  const staging = mkdtempSync(join(dirname(target), ".copy-"));
  const staged = join(staging, "file");
  try {
    copyFileSync(source, staged);
    verifyFile(staged, asset);
    renameSync(staged, target);
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

function importMedia(db, root, kind, source) {
  if (!kinds.has(kind)) throw new Error("Categoria de mídia inválida.");
  const original = realpathSync(source);
  if (!lstatSync(original).isFile()) throw new Error("Selecione um arquivo regular.");
  const staging = mkdtempSync(join(root, ".import-"));
  const staged = join(staging, "file");
  try {
    copyFileSync(original, staged);
    const asset = { id: randomUUID(), kind, original_name: basename(source), ...fileInfo(staged) };
    asset.relative_path = `media/${kind}/${asset.sha256}`;
    copyAsset(staged, mediaPath(root, asset, true), asset);
    db.prepare(`INSERT INTO media_assets (id, kind, relative_path, original_name, sha256, size)
      VALUES (?, ?, ?, ?, ?, ?)`).run(asset.id, kind, asset.relative_path, asset.original_name, asset.sha256, asset.size);
    return asset;
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

function catalog(db) {
  return db.prepare("SELECT id, kind, relative_path, original_name, sha256, size FROM media_assets ORDER BY id").all();
}

module.exports = { catalog, copyAsset, fileInfo, importMedia, mediaPath, verifyFile };
