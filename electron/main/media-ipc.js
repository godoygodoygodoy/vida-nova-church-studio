const { createReadStream, lstatSync } = require("node:fs");
const { extname } = require("node:path");
const { Readable } = require("node:stream");
const { catalog, copyAsset, importMedia, mediaPath } = require("./media-library");
const { validId } = require("./presentations");

const types = {
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".gif": "image/gif", ".avif": "image/avif",
  ".mp4": "video/mp4", ".webm": "video/webm",
  ".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".obj": "model/obj",
};
const categories = {
  images: ["png", "jpg", "jpeg", "webp", "gif", "avif"],
  videos: ["mp4", "webm"],
  backgrounds: ["png", "jpg", "jpeg", "webp", "gif", "avif", "mp4", "webm"],
  models: ["glb", "gltf", "obj"],
  other: null,
};

function references(db) {
  return new Set(db.prepare(`SELECT DISTINCT json_extract(slide.value, '$.mediaId') AS id
    FROM presentations, json_each(document, '$.slides') AS slide
    WHERE json_type(slide.value, '$.mediaId') = 'text'`).all().map(({ id }) => id));
}

function describe(asset, used) {
  const type = types[extname(asset.original_name).toLowerCase()];
  return { id: asset.id, kind: asset.kind, original_name: asset.original_name, size: asset.size,
    display: type?.split("/")[0] ?? null, used };
}

function registerMediaHandlers(ipcMain, dialog, isOperator, getDatabase, root, isMediaLive) {
  function register(channel, validate, action) {
    ipcMain.handle(channel, async (event, ...args) => {
      if (!isOperator(event)) return { ok: false, code: "FORBIDDEN" };
      if (!validate(args)) return { ok: false, code: "INVALID_ARGUMENT" };
      try {
        return { ok: true, value: await action(...args) };
      } catch (error) {
        console.error("Falha na biblioteca de mídia.", error);
        return { ok: false, code: "STORAGE_UNAVAILABLE" };
      }
    });
  }
  register("media:list", (args) => args.length === 0, () => {
    const db = getDatabase();
    const used = references(db);
    return catalog(db).map((asset) => describe(asset, used.has(asset.id)));
  });
  register("media:import", (args) => args.length === 1 && typeof args[0] === "string" && Object.hasOwn(categories, args[0]), async (kind) => {
    const extensions = categories[kind];
    const selection = await dialog.showOpenDialog({
      properties: ["openFile"],
      filters: extensions ? [{ name: "Arquivos compatíveis", extensions }] : undefined,
    });
    if (selection.canceled) return [];
    const [source] = selection.filePaths;
    if (extensions && !extensions.includes(extname(source).slice(1).toLowerCase())) {
      throw new Error("Formato incompatível com a categoria.");
    }
    return [describe(importMedia(getDatabase(), root, kind, source), false)];
  });
  register("media:remove", (args) => args.length === 1 && validId(args[0]), (id) => {
    const db = getDatabase();
    if (references(db).has(id) || isMediaLive(id)) return false;
    return db.prepare("DELETE FROM media_assets WHERE id = ?").run(id).changes > 0;
  });
  register("media:organize", (args) => {
    const [, kind, name] = args;
    return args.length === 3 && validId(args[0]) && typeof kind === "string" && Object.hasOwn(categories, kind) &&
      typeof name === "string" && name.trim().length > 0 && name.length <= 240 && !/[\\/:*?"<>|\p{Cc}]/u.test(name);
  }, (id, kind, name) => {
    const db = getDatabase();
    const original = db.prepare("SELECT * FROM media_assets WHERE id = ?").get(id);
    if (!original) throw new Error("Arquivo ausente no catálogo.");
    const originalExtension = extname(original.original_name);
    const extension = originalExtension.toLowerCase();
    const allowed = categories[kind];
    if (allowed && !allowed.includes(extension.slice(1))) throw new Error("Formato incompatível com a categoria.");
    const updated = { ...original, kind, original_name: name.trim() + originalExtension,
      relative_path: `media/${kind}/${original.sha256}` };
    if (kind !== original.kind) copyAsset(mediaPath(root, original), mediaPath(root, updated, true), updated);
    db.prepare("UPDATE media_assets SET kind = ?, original_name = ?, relative_path = ? WHERE id = ?")
      .run(kind, updated.original_name, updated.relative_path, id);
    return describe(updated, references(db).has(id) || isMediaLive(id));
  });
}

function registerMediaProtocol(protocol, getDatabase, root) {
  protocol.handle("vncs-media", (request) => {
    const url = new URL(request.url);
    const id = url.pathname.slice(1);
    if (!["GET", "HEAD"].includes(request.method) || url.host !== "asset" || !validId(id)) {
      return new Response(null, { status: 404 });
    }
    try {
      const asset = getDatabase().prepare("SELECT * FROM media_assets WHERE id = ?").get(id);
      const type = asset && types[extname(asset.original_name).toLowerCase()];
      if (!type) return new Response(null, { status: 404 });
      const path = mediaPath(root, asset);
      const stat = lstatSync(path);
      if (!stat.isFile() || stat.size !== asset.size) return new Response(null, { status: 404 });
      const headers = { "Content-Type": type, "Accept-Ranges": "bytes", "X-Content-Type-Options": "nosniff" };
      if (type.startsWith("model/")) headers["Access-Control-Allow-Origin"] = "*";
      let start = 0;
      let end = stat.size - 1;
      const range = request.headers.get("range");
      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (match?.[1]) {
          start = Number(match[1]);
          if (match[2]) end = Math.min(end, Number(match[2]));
        } else if (match?.[2]) {
          start = Math.max(0, stat.size - Number(match[2]));
        }
        if (!match || (!match[1] && !match[2]) || start > end) {
          return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${stat.size}` } });
        }
        headers["Content-Range"] = `bytes ${start}-${end}/${stat.size}`;
      }
      headers["Content-Length"] = String(end - start + 1);
      const body = request.method === "HEAD" || stat.size === 0 ? null :
        Readable.toWeb(createReadStream(path, { start, end }));
      return new Response(body, { status: range ? 206 : 200, headers });
    } catch {
      return new Response(null, { status: 404 });
    }
  });
}

module.exports = { registerMediaHandlers, registerMediaProtocol };
