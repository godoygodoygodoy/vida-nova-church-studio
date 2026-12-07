const assert = require("node:assert/strict");
const { test } = require("node:test");
const { parsePlainLyrics, parseVtt } = require("../src/modules/lyrics/parser.ts");
const { readLyricsArchive } = require("../electron/main/lyrics-archive.js");

test("plain lyrics keep stanza boundaries and punctuation", () => {
  const output = parsePlainLyrics("\uFEFFGraça!\r\nLuz.\r\n\r\nNovo refrão.", 2);
  assert.deepEqual(output.lines.map(({ text }) => text), ["Graça!\nLuz.", "Novo refrão."]);
  assert.equal(output.duration, 10);
});

test("SRT timestamps and cue line breaks remain intact", () => {
  const output = parseVtt("1\n00:01:02,250 --> 00:01:04,500\nDuas\nlinhas");
  assert.deepEqual(output.lines.map(({ text, startTime, endTime }) => ({ text, startTime, endTime })),
    [{ text: "Duas\nlinhas", startTime: 62.25, endTime: 64.5 }]);
});

test("opens lyric archives in memory and rejects traversal and oversized packages", async () => {
  const valid = Buffer.from("UEsDBBQAAAAAAPiBh10Yq6QvGgAAABoAAAAPAAAAbHlyaWNzL3RleHQudHh0VmVyc28gY29tIGFjZW50bzogYWRvcmE/P29QSwECFAAUAAAAAAD4gYddGKukLxoAAAAaAAAADwAAAAAAAAAAAAAAgAEAAAAAbHlyaWNzL3RleHQudHh0UEsFBgAAAAABAAEAPQAAAEcAAAAAAA==", "base64");
  const traversal = Buffer.from("UEsDBBQAAAAAAPiBh10Yq6QvGgAAABoAAAALAAAALi4vdGV4dC50eHRWZXJzbyBjb20gYWNlbnRvOiBhZG9yYT8/b1BLAQIUABQAAAAAAPiBh10Yq6QvGgAAABoAAAALAAAAAAAAAAAAAACAAQAAAAAuLi90ZXh0LnR4dFBLBQYAAAAAAQABADkAAABDAAAAAAA=", "base64");
  const [file] = await readLyricsArchive(valid);
  assert.equal(file.name, "lyrics/text.txt");
  assert.match(Buffer.from(file.bytes).toString("utf8"), /adora..o/);
  await assert.rejects(readLyricsArchive(traversal), /inseguro/);
  await assert.rejects(readLyricsArchive(Buffer.alloc(8 * 1024 * 1024 + 1)), /limite/);
});
