const families = ["fade", "kinetic", "mask", "light", "zoom", "transform"];
const range = (value, min, max) => typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;

function validMotion(spec) {
  return spec && families.includes(spec.family) && Number.isInteger(spec.variant) && range(spec.variant, 0, 2) &&
    ["block", "line", "word"].includes(spec.unit) && ["linear", "in", "out", "in-out", "smooth", "expo"].includes(spec.easing) &&
    range(spec.start, 0, 60000) && range(spec.duration, 100, 60000) && range(spec.speed, .1, 5) &&
    range(spec.stagger, 0, 2000) && range(spec.intensity, 0, 2) &&
    Array.isArray(spec.keyframes) && spec.keyframes.length >= 2 && spec.keyframes.length <= 16 &&
    spec.keyframes.every((frame, index) => frame && range(frame.time, 0, 1) && range(frame.value, 0, 1) &&
      (index === 0 || spec.keyframes[index - 1].time < frame.time));
}

function registerMotionHandlers(ipcMain, isOperator, getDatabase, validId) {
  function register(name, validate, action) {
    ipcMain.handle(`motion:${name}`, (event, ...args) => {
      if (!isOperator(event)) return { ok: false, code: "FORBIDDEN" };
      if (!validate(args)) return { ok: false, code: "INVALID_ARGUMENT" };
      try { return { ok: true, value: action(getDatabase(), ...args) }; }
      catch (error) {
        console.error("Falha nas predefinições de movimento.", error);
        return { ok: false, code: "STORAGE_UNAVAILABLE" };
      }
    });
  }
  register("list", (a) => !a.length, (db) =>
    db.prepare("SELECT document FROM motion_presets ORDER BY name, id").all().map(({ document }) => JSON.parse(document)));
  register("save", (a) => a.length === 1 && a[0] && validId(a[0].id) &&
    typeof a[0].name === "string" && a[0].name.trim().length > 0 && a[0].name.length <= 120 &&
    typeof a[0].favorite === "boolean" && validMotion(a[0].motion), (db, p) => {
    const preset = { ...p, name: p.name.trim() };
    db.prepare(`INSERT INTO motion_presets VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET name=excluded.name, document=excluded.document`).run(p.id, preset.name, JSON.stringify(preset));
    return preset;
  });
  register("remove", (a) => a.length === 1 && validId(a[0]), (db, id) =>
    db.prepare("DELETE FROM motion_presets WHERE id = ?").run(id).changes > 0);
}

module.exports = { validMotion, registerMotionHandlers };
