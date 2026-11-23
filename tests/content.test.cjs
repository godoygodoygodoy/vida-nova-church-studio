const assert = require("node:assert/strict");
const { test } = require("node:test");
const { loadBible } = require("../electron/main/bible");
const { validMotion } = require("../electron/main/motion");
const { motionNames, motionStyle, motionValue, newMotion } = require("../src/modules/motion/engine.ts");

test("the offline Bible package contains all books and parses its verse numbering", () => {
  const bible = loadBible();
  assert.equal(bible.books.size, 66);
  assert.equal(bible.verses.length, 31102);
  assert.equal(bible.books.get("GEN").chapters.get(1)[0].number, "1");
  assert.equal(bible.books.get("REV").chapters.get(22).at(-1).number, "21");
});

test("all animation families produce deterministic styles with valid default keyframes", () => {
  for (const family of Object.keys(motionNames)) {
    for (const variant of [0, 1, 2]) {
      const spec = { ...newMotion(family), variant };
      assert.equal(validMotion(spec), true);
      const time = spec.duration / 2;
      assert.deepEqual(motionStyle(spec, time), motionStyle(spec, time));
      assert.notDeepEqual(motionStyle(spec, time), motionStyle(spec, spec.duration));
    }
  }
  const spec = { ...newMotion(), easing: "linear", stagger: 100 };
  assert.equal(motionValue(spec, 650, 1), .5);
  assert.equal(validMotion({ ...spec, keyframes: [{ time: 0, value: 0 }, { time: 0, value: 1 }] }), false);
});
