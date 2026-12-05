const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createMusicSearch, normalizeText } = require("../electron/main/music-providers");

test("metadata lookup preserves priority and deduplicates equivalent recordings across providers", async () => {
  const search = createMusicSearch([
    { id: "catalog-a", name: "Catalog A", searchMetadata: async () => [
      { id: "a", title: "Canção da Vida", artist: "Ministério Vida", lyrics: "must not be returned" },
      { id: "bad", title: "Missing artist" },
    ] },
    { id: "catalog-b", name: "Catalog B", searchMetadata: async () => [
      { id: "b", title: "Cancao da Vida", artist: "Ministerio Vida" },
      { id: "c", title: "Outra Canção", artist: "Outro Artista" },
    ] },
    { id: "catalog-c", name: "Catalog C", searchMetadata: async () => { throw new Error("unavailable"); } },
  ]);
  assert.deepEqual(await search("canção"), [
    { id: "a", title: "Canção da Vida", artist: "Ministério Vida" },
    { id: "c", title: "Outra Canção", artist: "Outro Artista" },
  ]);
});

test("a failed provider does not hide results from available providers", async () => {
  const search = createMusicSearch([
    { id: "offline", name: "Offline", searchMetadata: async () => { throw new Error("offline"); } },
    { id: "online", name: "Online", searchMetadata: async () => [{ id: "1", title: "Song", artist: "Artist" }] },
  ]);
  assert.equal((await search("song")).length, 1);
});

test("all provider failures surface a useful error", async () => {
  const search = createMusicSearch([{ id: "offline", name: "Offline", searchMetadata: async () => { throw new Error("offline"); } }]);
  await assert.rejects(search("song"), /offline/);
});

test("invalid queries and provider definitions are rejected", async () => {
  assert.throws(() => createMusicSearch([{ searchMetadata() {} }]), /id, name/);
  const search = createMusicSearch([{ id: "ok", name: "OK", searchMetadata: async () => [] }]);
  await assert.rejects(search(" "), /dois caracteres/);
});

test("normalization folds accents and punctuation for cross-provider matching", () => {
  assert.equal(normalizeText("  Coração & Vida! "), "coracao vida");
});
