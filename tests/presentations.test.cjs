const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { test } = require("node:test");
const { openDatabase } = require("../electron/main/database");
const { registerPresentationHandlers } = require("../electron/main/presentations");

test("persists a versioned presentation in slide order and rejects invalid writes", () => {
  const database = openDatabase(":memory:");
  try {
    const handlers = new Map();
    registerPresentationHandlers({ handle: (channel, handler) => handlers.set(channel, handler) },
      (event) => event === "operator", () => database);
    const call = (name, ...args) => handlers.get(`presentations:${name}`)("operator", ...args);
    const slide = {
      id: randomUUID(), text: "Primeiro", background: "#141018", color: "#ffffff", font: "Arial",
      size: 72, weight: 600, align: "center", vertical: "center", spacing: 0, lineHeight: 1.2,
      margin: 8, opacity: 1, mediaId: null, advance: "inherit", duration: 5000, transition: "cut",
    };
    const second = { ...slide, id: randomUUID(), text: "Segundo" };
    const document = { id: randomUUID(), version: 1, title: " Culto ", mode: "automatic", interval: 5000,
      slides: [slide, second] };
    assert.equal(handlers.get("presentations:save")("output", document).code, "FORBIDDEN");
    assert.equal(call("save", { ...document, slides: [slide, slide] }).code, "INVALID_ARGUMENT");
    assert.equal(call("save", { ...document, interval: 0 }).code, "INVALID_ARGUMENT");
    assert.equal(call("save", document).value.title, "Culto");
    assert.equal(call("save", { ...document, slides: [second, slide] }).ok, true);
    assert.deepEqual(call("list").value[0].slides.map(({ id }) => id), [second.id, slide.id]);
    assert.deepEqual(call("remove", document.id), { ok: true, value: true });
    assert.deepEqual(call("list").value, []);
  } finally {
    database.close();
  }
});
