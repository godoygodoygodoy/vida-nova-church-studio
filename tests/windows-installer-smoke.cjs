const assert = require("node:assert/strict");
const fs = require("node:fs");
const { resolve, join } = require("node:path");
const { spawnSync } = require("node:child_process");
const { DatabaseSync } = require("node:sqlite");
const { schemaVersion } = require("../electron/main/database");

assert.equal(process.platform, "win32");
const [baseline, candidate] = process.argv.slice(2).map((file) => resolve(file));
const video = process.argv[4] ? resolve(process.argv[4]) : null;
assert.ok(baseline && fs.existsSync(baseline) && candidate && fs.existsSync(candidate));
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
delete env.VNCS_TEST_PROFILE;

function run(file, args, extra = {}, stdio = "inherit") {
  const result = spawnSync(file, args, { env: { ...env, ...extra }, windowsHide: true, stdio, encoding: "utf8", timeout: 120000 });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, file + (result.stderr ?? ""));
  return result.stdout;
}

const installed = run("powershell.exe", ["-NoProfile", "-Command",
  "Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*' -ErrorAction SilentlyContinue | Where-Object DisplayName -eq 'Vida Nova Church Studio' | Select-Object -ExpandProperty DisplayName"], {}, "pipe");
assert.ok(!installed.trim(), "Use uma conta de teste sem instalação registrada do Studio.");

const root = fs.mkdtempSync(resolve("release", "installer-smoke-"));
const install = join(root, "installed");
const profile = join(root, "profile");
const exe = join(install, "Vida Nova Church Studio.exe");
const backup = join(root, "backup-v2");
const recovery = join(root, "backup-before-restore");
function setup(file) {
  run(file, ["/S", "/D=" + install]);
  assert.ok(fs.existsSync(exe));
}
function uninstall() {
  if (!fs.existsSync(install)) return;
  const name = fs.readdirSync(install).find((file) => /^Uninstall.*\.exe$/i.test(file));
  if (name) run(join(install, name), ["/S"]);
}
function storage(...args) { run(exe, ["--user-data-dir=" + profile, "--storage", ...args]); }
function readDatabase(action, readOnly = true) {
  const db = new DatabaseSync(join(profile, "studio.sqlite"), { readOnly });
  try { return action(db); }
  finally { db.close(); }
}
const currentSchema = () => readDatabase((db) => db.prepare("PRAGMA user_version").get().user_version);

console.log("Perfil e instalação de teste:", root);
setup(candidate);
try {
  run(process.execPath, ["tests/desktop-smoke.cjs", exe]);
  console.log("Instalação limpa e abertura da versão candidata verificadas.");
} finally { uninstall(); }

setup(baseline);
try {
  storage("import", "images", resolve("assets/branding/vncs.png"));
  const sample = join(root, "vncs-test.obj");
  fs.writeFileSync(sample, "o Triangle\nv -1 -1 0\nv 1 -1 0\nv 0 1 0\nf 1 2 3\n");
  storage("import", "models", sample);
  if (video) storage("import", "videos", video);
  assert.equal(currentSchema(), 2);
  readDatabase((db) => db.prepare("INSERT INTO preferences VALUES (?,?)").run("dashboard.showRecentActivity", "false"), false);
  storage("backup", backup);
  setup(candidate);
  run(process.execPath, ["tests/desktop-smoke.cjs", exe], {
    VNCS_TEST_PROFILE: profile, VNCS_TEST_VIDEO: video ? require("node:path").basename(video) : "",
  });
  assert.equal(currentSchema(), schemaVersion);
  storage("validate", backup);
  storage("restore", backup, recovery);
  assert.equal(currentSchema(), schemaVersion);
  assert.ok(fs.existsSync(join(recovery, "manifest.json")));
  readDatabase((db) => {
    const row = db.prepare("SELECT relative_path FROM media_assets WHERE original_name='vncs.png'").get();
    assert.deepEqual(fs.readFileSync(join(profile, row.relative_path)), fs.readFileSync("assets/branding/vncs.png"));
    assert.equal(db.prepare("SELECT value FROM preferences WHERE key='dashboard.showRecentActivity'").get().value, "false");
  });
  console.log("Atualização da 0.02, mídia legada e restauração migrada de backup verificadas.");
} finally { uninstall(); }

assert.equal(currentSchema(), schemaVersion);
setup(candidate);
try {
  assert.equal(currentSchema(), schemaVersion);
  console.log("Desinstalação e reinstalação preservaram o perfil isolado.");
} finally { uninstall(); }
