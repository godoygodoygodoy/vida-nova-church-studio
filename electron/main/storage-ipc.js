const { join } = require("node:path");
const { randomUUID } = require("node:crypto");
const { createBackup, restoreBackup, validateBackup } = require("./storage-backup");
const { schemaVersion } = require("./database");

function registerStorageHandlers({ ipcMain, dialog, clipboard, app, isOperator, getDatabase, closeDatabase, isLive }) {
  function register(channel, check, run) {
    ipcMain.handle(`storage:${channel}`, async (event, ...args) => {
      if (!isOperator(event)) return { ok: false, code: "FORBIDDEN" };
      if (!check(args)) return { ok: false, code: "INVALID_ARGUMENT" };
      try { return { ok: true, value: await run(...args) }; }
      catch (error) {
        console.error("Falha na operação local de armazenamento.", error);
        return { ok: false, code: "STORAGE_UNAVAILABLE" };
      }
    });
  }
  const empty = (args) => args.length === 0;
  const stamp = () => `${new Date().toISOString().replace(/[:.]/g, "-")}-${randomUUID().slice(0, 8)}`;
  async function folder(title) {
    const selection = await dialog.showOpenDialog({ title, properties: ["openDirectory"] });
    return selection.canceled ? null : selection.filePaths[0];
  }
  register("info", empty, () => ({
    version: app.getVersion(), schema: schemaVersion,
    media: getDatabase().prepare("SELECT count(*) AS amount FROM media_assets").get().amount,
  }));
  register("backup", empty, async () => {
    const destination = await folder("Pasta para salvar o backup");
    if (!destination) return null;
    if (isLive()) throw new Error("Encerre a sessão de projeção antes do backup.");
    getDatabase();
    return { path: createBackup(app.getPath("userData"), join(destination, `VNCS Backup ${stamp()}`)) };
  });
  register("restore", empty, async () => {
    const source = await folder("Selecione a pasta do backup VNCS");
    if (!source) return null;
    const destination = await folder("Selecione outra pasta para preservar o perfil atual");
    if (!destination) return null;
    if (isLive()) throw new Error("Encerre a sessão de projeção antes da restauração.");
    validateBackup(source);
    const answer = await dialog.showMessageBox({
      type: "warning", title: "Restaurar dados locais",
      message: "Restaurar o banco e as referências de mídia deste backup?",
      detail: "Uma cópia do perfil atual será criada antes da substituição.",
      buttons: ["Cancelar", "Restaurar"], cancelId: 0, defaultId: 0,
    });
    if (answer.response !== 1) return null;
    if (isLive()) throw new Error("Encerre a sessão de projeção antes da restauração.");
    closeDatabase();
    return restoreBackup(app.getPath("userData"), source, join(destination, `VNCS Antes da Restauração ${stamp()}`));
  });
  register("copy-reference", (args) => args.length === 1 && typeof args[0] === "string" && args[0].length > 0 && args[0].length <= 10000,
    (text) => { clipboard.writeText(text); return true; });
}

module.exports = { registerStorageHandlers };
