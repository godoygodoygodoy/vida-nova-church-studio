const { test } = require("node:test");
const assert = require("node:assert/strict");
const { appearanceTokens, contrast, palettes, fromHsl, validHex } = require("../src/modules/settings/appearance.ts");

test("keeps labels and fields legible with both themes and extreme palettes", () => {
  for (const colors of [...palettes.map(({ colors }) => colors), Array(4).fill("#000000"), Array(4).fill("#ffffff")]) {
    for (const dark of [false, true]) {
      const tokens = appearanceTokens(colors, dark);
      for (const [foreground, background, minimum] of [
        ["--text", "--surface", 7], ["--muted", "--surface", 4.5], ["--accent", "--surface", 4.5],
        ["--on-action", "--action", 4.5], ["--field-border", "--surface", 3],
      ]) assert.ok(contrast(tokens[foreground], tokens[background]) >= minimum);
    }
  }
});

test("validates HEX and maps HSL endpoints", () => {
  assert.equal(fromHsl(0, 100, 50), "#FF0000");
  assert.equal(fromHsl(180, 100, 50), "#00FFFF");
  assert.ok(validHex("#FEF1D7"));
  assert.equal(validHex("#FEF"), false);
});
