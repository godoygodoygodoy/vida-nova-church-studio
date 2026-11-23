const { validMotion } = require("./motion");
const validId = (value) => typeof value === "string" && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(value);
const color = (value) => typeof value === "string" && /^#[a-f\d]{6}$/i.test(value);
const range = (value, min, max) => typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;

function validSlide(slide) {
  return slide && validId(slide.id) && typeof slide.text === "string" && slide.text.length <= 10000 &&
    (slide.section === undefined || (typeof slide.section === "string" && slide.section.length <= 120)) &&
    color(slide.background) && color(slide.color) && ["Arial", "Georgia", "Verdana"].includes(slide.font) &&
    range(slide.size, 12, 200) && [400, 600, 700].includes(slide.weight) &&
    ["left", "center", "right"].includes(slide.align) && ["start", "center", "end"].includes(slide.vertical) &&
    range(slide.spacing, 0, 20) && range(slide.lineHeight, 1, 3) && range(slide.margin, 0, 24) &&
    range(slide.opacity, 0, 1) && (slide.mediaId === null || validId(slide.mediaId)) &&
    (slide.mediaType === undefined || ["image", "video"].includes(slide.mediaType)) &&
    (slide.videoAudio === undefined || typeof slide.videoAudio === "boolean") &&
    (slide.motion === undefined || validMotion(slide.motion)) &&
    (slide.backgroundMotion === undefined || validMotion(slide.backgroundMotion)) &&
    (slide.particles === undefined || (Number.isInteger(slide.particles) && range(slide.particles, 0, 36))) &&
    (slide.layers === undefined || (Array.isArray(slide.layers) && slide.layers.length <= 16 &&
      slide.layers.every((layer) => layer && validId(layer.id) && typeof layer.text === "string" && layer.text.length <= 1000 &&
        (layer.kind === undefined || ["text", "circle", "rectangle"].includes(layer.kind)) &&
        color(layer.color) && range(layer.size, 12, 200) && range(layer.x, 0, 100) && range(layer.y, 0, 100) &&
        (layer.motion === undefined || validMotion(layer.motion))) &&
      new Set(slide.layers.map(({ id }) => id)).size === slide.layers.length)) &&
    ["inherit", "manual", "automatic"].includes(slide.advance) && range(slide.duration, 500, 3600000) &&
    ["cut", "fade", "slide", "zoom", "reveal"].includes(slide.transition);
}

function validDocument(document) {
  return document && document.version === 1 && validId(document.id) &&
    typeof document.title === "string" && document.title.trim().length > 0 && document.title.length <= 120 &&
    ["manual", "automatic", "custom"].includes(document.mode) && range(document.interval, 500, 3600000) &&
    Array.isArray(document.slides) && document.slides.length <= 250 &&
    document.slides.every(validSlide) &&
    new Set(document.slides.map((slide) => slide.id)).size === document.slides.length;
}

function rowToRecord(row) {
  return { ...JSON.parse(row.document), createdAt: row.created_at, updatedAt: row.updated_at };
}

function registerPresentationHandlers(ipcMain, isOperator, getDatabase) {
  function register(channel, validate, operation) {
    ipcMain.handle(channel, (event, ...args) => {
      if (!isOperator(event)) return { ok: false, code: "FORBIDDEN" };
      if (!validate(args)) return { ok: false, code: "INVALID_ARGUMENT" };
      try {
        return { ok: true, value: operation(getDatabase(), ...args) };
      } catch (error) {
        console.error("Falha no catálogo de apresentações.", error);
        return { ok: false, code: "STORAGE_UNAVAILABLE" };
      }
    });
  }

  register("presentations:list", (args) => args.length === 0, (db) =>
    db.prepare("SELECT * FROM presentations ORDER BY updated_at DESC, id").all().map(rowToRecord));
  register("presentations:save", (args) => args.length === 1 && validDocument(args[0]), (db, input) => {
    const document = { ...input, title: input.title.trim() };
    const assetExists = db.prepare("SELECT 1 FROM media_assets WHERE id = ?");
    for (const slide of document.slides) {
      if (slide.mediaId && !assetExists.get(slide.mediaId)) throw new Error("Mídia do slide ausente no catálogo.");
    }
    const now = new Date().toISOString();
    return rowToRecord(db.prepare(`
      INSERT INTO presentations (id, title, document, created_at, updated_at) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET title = excluded.title, document = excluded.document, updated_at = excluded.updated_at
      RETURNING *
    `).get(document.id, document.title, JSON.stringify(document), now, now));
  });
  register("presentations:remove", (args) => args.length === 1 && validId(args[0]), (db, id) => {
    if (db.prepare(`SELECT 1 FROM services, json_each(document, '$.items') AS item
      WHERE json_extract(item.value, '$.contentId') = ? AND json_extract(item.value, '$.content') IN ('presentation','bible') LIMIT 1`).get(id)) return false;
    return db.prepare("DELETE FROM presentations WHERE id = ?").run(id).changes > 0;
  });
}

module.exports = { registerPresentationHandlers, validDocument, validId };
