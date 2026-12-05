const assert = require("node:assert/strict");
const { test } = require("node:test");
const { previewLineIndex } = require("../src/modules/lyrics/preview-line.ts");

test("manual verse selection and adjoining timing boundaries display the intended verse", () => {
  const lines = [{ startTime: 0, endTime: 4 }, { startTime: 4, endTime: 8 }];
  assert.equal(previewLineIndex(lines, 4, 1), 1);
  assert.equal(previewLineIndex(lines, 4), 1);
  assert.equal(previewLineIndex(lines, 4, 0), 0);
  assert.equal(previewLineIndex([], 4), -1);
});
