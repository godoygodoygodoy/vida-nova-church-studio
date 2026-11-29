const { validId } = require("./presentations");

const text = (value, max) => typeof value === "string" && value.length <= max;
const title = (value) => text(value, 120) && value.trim().length > 0;
const modes = ["manual", "automatic", "custom"];
const serviceKinds = ["Abertura", "Oração", "Louvor", "Avisos", "Oferta", "Pregação", "Leitura bíblica", "Encerramento", "Personalizado"];

function validSong(song) {
  return song && validId(song.id) && title(song.title) && text(song.artist, 120) &&
    text(song.composer, 120) && text(song.key, 24) && text(song.notes, 4000) &&
    modes.includes(song.mode) && Number.isInteger(song.interval) && song.interval >= 500 && song.interval <= 3600000 &&
    Array.isArray(song.sections) && song.sections.length <= 100 && song.sections.every((section) =>
      section && validId(section.id) && title(section.name) && Array.isArray(section.slides) &&
      section.slides.length <= 100 && section.slides.every((slide) => text(slide, 10000)) &&
      (section.timing === undefined || (Array.isArray(section.timing) && section.timing.length <= section.slides.length &&
        section.timing.every((item) => item === null || (item && ["inherit", "manual", "automatic"].includes(item.advance) &&
          Number.isInteger(item.duration) && item.duration >= 500 && item.duration <= 3600000))))) &&
    song.sections.reduce((count, section) => count + section.slides.length, 0) <= 250 &&
    new Set(song.sections.map(({ id }) => id)).size === song.sections.length &&
    (song.source === undefined || (song.source?.provider === "MusicBrainz" && validId(song.source.id)));
}

function validService(service) {
  return service && validId(service.id) && title(service.title) && typeof service.date === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(service.date) &&
    Number.isFinite(Date.parse(service.date)) && text(service.notes, 4000) &&
    Array.isArray(service.items) && service.items.length <= 200 &&
    service.items.every((item) => item && validId(item.id) && title(item.name) && serviceKinds.includes(item.kind) &&
      ["none", "song", "presentation", "bible"].includes(item.content) &&
      (item.content === "none" ? item.contentId === null : validId(item.contentId))) &&
    new Set(service.items.map(({ id }) => id)).size === service.items.length;
}

function songRecord(row) {
  return { ...JSON.parse(row.document), usedAt: row.used_at };
}

function registerServiceHandlers(ipcMain, isOperator, getDatabase, searchMusic) {
  function register(channel, check, action) {
    ipcMain.handle(channel, async (event, ...args) => {
      if (!isOperator(event)) return { ok: false, code: "FORBIDDEN" };
      if (!check(args)) return { ok: false, code: "INVALID_ARGUMENT" };
      try { return { ok: true, value: await action(getDatabase(), ...args) }; }
      catch (error) {
        console.error("Falha na operação de repertório ou culto.", error.message);
        return { ok: false, code: "STORAGE_UNAVAILABLE", message: channel === "songs:search-online" ? error.message : undefined };
      }
    });
  }
  register("songs:list", (a) => !a.length, (db) =>
    db.prepare("SELECT document, used_at FROM songs ORDER BY updated_at DESC, id").all().map(songRecord));
  register("songs:save", (a) => a.length === 1 && validSong(a[0]), (db, song) => {
    const document = { ...song, title: song.title.trim() };
    return songRecord(db.prepare(`INSERT INTO songs (id, document, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET document=excluded.document, updated_at=excluded.updated_at
      RETURNING document, used_at`).get(document.id, JSON.stringify(document), new Date().toISOString()));
  });
  register("songs:remove", (a) => a.length === 1 && validId(a[0]), (db, id) => {
    if (serviceUses(db, "song", id)) return false;
    return db.prepare("DELETE FROM songs WHERE id = ?").run(id).changes > 0;
  });
  register("songs:search-online", (a) => a.length === 1 && text(a[0], 120) && a[0].trim().length >= 2,
    (_db, query) => searchMusic(query.trim()));
  register("services:list", (a) => !a.length, (db) =>
    db.prepare("SELECT document FROM services ORDER BY service_date, id").all().map((row) => JSON.parse(row.document)));
  register("services:save", (a) => a.length === 1 && validService(a[0]), (db, service) => {
    const song = db.prepare("SELECT 1 FROM songs WHERE id = ?");
    const presentation = db.prepare("SELECT 1 FROM presentations WHERE id = ?");
    if (service.items.some((item) => item.contentId &&
        !(item.content === "song" ? song : presentation).get(item.contentId))) throw new Error("Conteúdo indisponível.");
    const document = { ...service, title: service.title.trim() };
    db.prepare(`INSERT INTO services VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET service_date=excluded.service_date,document=excluded.document`)
      .run(document.id, document.date, JSON.stringify(document));
    return document;
  });
  register("services:remove", (a) => a.length === 1 && validId(a[0]), (db, id) =>
    db.prepare("DELETE FROM services WHERE id = ?").run(id).changes > 0);
}

function serviceUses(db, kind, id) {
  return db.prepare(`SELECT 1 FROM services, json_each(document, '$.items') AS item
    WHERE json_extract(item.value, '$.contentId') = ? AND json_extract(item.value, '$.content') IN (?, ?) LIMIT 1`)
    .get(id, kind, kind === "presentation" ? "bible" : kind);
}

module.exports = { registerServiceHandlers, validSong, validService, serviceUses };
