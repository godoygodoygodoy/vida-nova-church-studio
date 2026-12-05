const assert = require("node:assert/strict");
const { test } = require("node:test");
const { moveSongSlide, splitLyricsIntoSlides } = require("../src/modules/songs/lyrics-format.ts");

test("lyrics are split into two or four lines while blank lines preserve stanza boundaries", () => {
  assert.deepEqual(splitLyricsIntoSlides("A\nB\nC\nD\nE", 2), ["A\nB", "C\nD", "E"]);
  assert.deepEqual(splitLyricsIntoSlides("A\nB\n\nC\nD\nE", 4), ["A\nB", "C\nD\nE"]);
  assert.deepEqual(splitLyricsIntoSlides("  \n  "), []);
  assert.throws(() => splitLyricsIntoSlides("A", 3), RangeError);
});

test("moving a slide keeps its custom timing attached", () => {
  const section = { id: "section", name: "Verso", slides: ["first", "second", "third"],
    timing: [{ advance: "manual", duration: 1000 }, { advance: "automatic", duration: 2000 }, null] };
  const moved = moveSongSlide(section, 0, 1);
  assert.deepEqual(moved.slides, ["second", "first", "third"]);
  assert.deepEqual(moved.timing, [section.timing[1], section.timing[0], null]);
  assert.deepEqual(section.slides, ["first", "second", "third"]);
  assert.equal(moveSongSlide(section, 0, -1), section);
});

test("moving a slide with a short timing array preserves valid persisted defaults", () => {
  const { validSong } = require("../electron/main/services");
  const { randomUUID } = require("node:crypto");
  const section = { id: randomUUID(), name: "Verso", slides: ["one", "two", "three"],
    timing: [{ advance: "automatic", duration: 2500 }] };
  const moved = moveSongSlide(section, 0, 1);
  assert.deepEqual(moved.timing, [null, section.timing[0], null]);
  assert.equal(validSong({ id: randomUUID(), title: "Song", artist: "", composer: "", key: "", notes: "",
    mode: "custom", interval: 5000, sections: [moved] }), true);
});
