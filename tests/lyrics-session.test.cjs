const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createLyricsSession, validLyrics } = require("../electron/main/lyrics-session");
const { mergeLyricsSnapshot } = require("../src/modules/lyrics/useLyricsSession.ts");

const document = {
  version: 1, sourceFormat: "lrc", offsetMs: 0, duration: 8,
  lines: ["Verso", "Refrão"].map((text, index) => ({
    id: String(index), text, words: [], startTime: index * 4, endTime: (index + 1) * 4,
  })),
};

test("validates the lyric document before it reaches the projection host", () => {
  assert.equal(validLyrics(document), true);
  assert.equal(validLyrics({ ...document, lines: [] }), false);
  assert.equal(validLyrics({ ...document, lines: [...document.lines].reverse() }), false);
  assert.equal(validLyrics({ ...document, lines: [{ ...document.lines[0], text: "" }] }), false);
});

test("manual session keeps one timeline, survives snapshot reads and sequences stop", () => {
  let now = 1000;
  const snapshots = [];
  const session = createLyricsSession((snapshot) => snapshots.push(snapshot), () => now);
  const first = session.start(document, 0);
  now += 500;
  assert.equal(session.command("pause").active.time, 0.5);
  now += 6000;
  assert.equal(session.command("resume").active.time, 0.5);
  assert.equal(session.command("next").active.index, 1);
  assert.equal(session.state().active.id, first.active.id);
  assert.equal(session.command("previous").active.index, 0);
  assert.equal(session.jump(1).active.time, 4);
  assert.equal(session.command("stop").active, null);
  assert.deepEqual(snapshots.map(({ sequence }) => sequence), [1, 2, 3, 4, 5, 6, 7]);
});

test("a delayed snapshot cannot revive a stopped session", () => {
  const session = createLyricsSession(() => {});
  const active = session.start(document, 0);
  const next = session.jump(1);
  const stopped = session.command("stop");
  assert.strictEqual(mergeLyricsSnapshot(stopped, active), stopped);
  assert.strictEqual(mergeLyricsSnapshot(active, structuredClone(next)).active.document, document);
});
