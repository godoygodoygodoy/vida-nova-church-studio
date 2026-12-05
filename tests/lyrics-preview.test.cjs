const assert = require("node:assert/strict");
const { test } = require("node:test");
const { previewLineIndex } = require("../src/modules/lyrics/preview-line.ts");
const { toFoliaLines, getFoliaCurrentLineIndex } = require("../src/modules/lyrics/foliaAdapter.ts");

test("manual verse selection and adjoining timing boundaries display the intended verse", () => {
  const lines = [{ startTime: 0, endTime: 4 }, { startTime: 4, endTime: 8 }];
  assert.equal(previewLineIndex(lines, 4, 1), 1);
  assert.equal(previewLineIndex(lines, 4), 1);
  assert.equal(previewLineIndex(lines, 4, 0), 0);
  assert.equal(previewLineIndex([], 4), -1);
});

test("Folia conversion preserves lyric timing, chorus and syllables", () => {
  const syllables = [{ text: "Luz", startTime: 2, endTime: 3 }];
  const lines = toFoliaLines({ lines: [
    { id: "a", text: "Luz", translation: "Light", isChorus: true, startTime: 2, endTime: 3,
      words: [{ text: "Luz", startTime: 2, endTime: 3, syllables }] },
    { id: "b", text: "", startTime: 4, endTime: 5, words: [] },
  ] });
  assert.deepEqual(lines, [
    { id: "a", fullText: "Luz", translation: "Light", isChorus: true, startTime: 2, endTime: 3,
      words: [{ text: "Luz", startTime: 2, endTime: 3, syllables }] },
    { id: "b", fullText: "", startTime: 4, endTime: 5, words: [] },
  ]);
  assert.deepEqual(toFoliaLines({ lines: [] }), []);
  assert.equal(getFoliaCurrentLineIndex([], 2), -1);
  assert.equal(getFoliaCurrentLineIndex(lines, 3), 0);
  assert.equal(getFoliaCurrentLineIndex(lines, 4), 1);
});
