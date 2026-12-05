const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createMusicSearch } = require("../electron/main/music-providers");

test("metadata lookup keeps provider priority and excludes lyrics from the result", async () => {
  const search = createMusicSearch([
    { searchMetadata: async () => [{ id: "a", title: "First", artist: "Artist", lyrics: "text" }] },
    { searchMetadata: async () => [{ id: "a", title: "Second", artist: "Artist" }] },
    { searchMetadata: async () => { throw new Error("unavailable"); } },
  ]);
  assert.deepEqual(await search("song"), [{ id: "a", title: "First", artist: "Artist" }]);
});

test("a failed metadata service preserves its error for the operator", async () => {
  const search = createMusicSearch([{ searchMetadata: async () => { throw new Error("offline"); } }]);
  await assert.rejects(search("song"), /offline/);
});
