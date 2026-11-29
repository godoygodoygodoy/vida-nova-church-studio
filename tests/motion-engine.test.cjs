const assert = require("node:assert/strict");
const { test } = require("node:test");
const { motionEnd, motionStyle, motionValue, newMotion } = require("../src/modules/motion/engine.ts");

test("motion interpolation respects custom keyframes and easing boundaries", () => {
  const spec = {
    ...newMotion("kinetic"),
    easing: "linear",
    keyframes: [
      { time: 0, value: 0 },
      { time: 0.25, value: 0.8 },
      { time: 1, value: 1 },
    ],
  };
  assert.equal(motionValue(spec, 0), 0);
  assert.equal(motionValue(spec, 275), 0.8);
  assert.equal(motionValue(spec, 1100), 1);
  assert.equal(motionValue(spec, 2000), 1);
});

test("staggered units and composition duration include the final animated unit", () => {
  const spec = { ...newMotion("fade"), unit: "word", duration: 1000, speed: 1, stagger: 120 };
  assert.ok(Math.abs(motionValue(spec, 100, 0) - 0.19) < 1e-9);
  assert.ok(Math.abs(motionValue(spec, 220, 1) - 0.19) < 1e-9);
  assert.equal(motionEnd(spec, "um dois tres quatro"), 1360);
});

test("smooth and exponential easing stay bounded and reach their endpoints", () => {
  for (const easing of ["smooth", "expo"]) {
    const spec = { ...newMotion("fade"), easing };
    assert.equal(motionValue(spec, 0), 0);
    assert.equal(motionValue(spec, 1100), 1);
    for (const elapsed of [100, 250, 550, 800, 1000]) {
      const value = motionValue(spec, elapsed);
      assert.equal(Number.isFinite(value), true);
      assert.equal(value >= 0 && value <= 1, true);
    }
  }
});

test("all animation families return finite styles throughout their timeline", () => {
  for (const family of ["fade", "kinetic", "mask", "light", "zoom", "transform"]) {
    for (const variant of [0, 1, 2]) {
      const spec = { ...newMotion(family), variant };
      for (const elapsed of [-100, 0, 250, 550, 1100, 1500]) {
        const style = motionStyle(spec, elapsed);
        for (const value of Object.values(style)) {
          if (typeof value === "number") assert.equal(Number.isFinite(value), true);
          else if (typeof value === "string") assert.equal(value.includes("NaN"), false);
        }
      }
    }
  }
});

test("motion end accounts for line count and word count independently", () => {
  const line = { ...newMotion(), unit: "line", duration: 900, speed: 1, stagger: 80 };
  const word = { ...newMotion(), unit: "word", duration: 900, speed: 1, stagger: 80 };
  assert.equal(motionEnd(line, "linha 1\nlinha 2\nlinha 3"), 1060);
  assert.equal(motionEnd(word, "um dois tres"), 1060);
});
