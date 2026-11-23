// @ts-check

/** @type {import("../../src/shared/ipc/preferences").PreferencesChannels} */
const channels = {
  get: "preferences:dashboard:get",
  update: "preferences:dashboard:update",
};

/** @typedef {import("../../src/shared/ipc/preferences").DashboardPreferences} DashboardPreferences */
/** @typedef {import("../../src/shared/ipc/preferences").PreferencesResult} PreferencesResult */
/** @typedef {import("node:sqlite").DatabaseSync} DatabaseSync */

const key = "dashboard.showRecentActivity";

/** @param {unknown} value @returns {value is DashboardPreferences} */
function isDashboardPreferences(value) {
  return value !== null &&
    typeof value === "object" &&
    Object.keys(value).length === 1 &&
    Object.hasOwn(value, "showRecentActivity") &&
    "showRecentActivity" in value &&
    typeof value.showRecentActivity === "boolean";
}

/**
 * @param {import("electron").IpcMain} ipcMain
 * @param {(event: import("electron").IpcMainInvokeEvent) => boolean} isOperator
 * @param {() => DatabaseSync} getDatabase
 */
function registerPreferencesHandlers(ipcMain, isOperator, getDatabase) {
  /**
   * @param {() => DashboardPreferences} execute
   * @returns {PreferencesResult}
   */
  function withStorage(execute) {
    try {
      return { ok: true, value: execute() };
    } catch (error) {
      console.error("Falha no armazenamento das preferências do painel.", error);
      return { ok: false, code: "STORAGE_UNAVAILABLE" };
    }
  }

  ipcMain.handle(channels.get, (event, ...args) => {
    if (!isOperator(event)) return { ok: false, code: "FORBIDDEN" };
    if (args.length !== 0) return { ok: false, code: "INVALID_ARGUMENT" };

    return withStorage(() => {
      const row = getDatabase().prepare("SELECT value FROM preferences WHERE key = ?").get(key);
      if (row && row.value !== "true" && row.value !== "false") {
        throw new Error("Valor armazenado inválido para a atividade recente.");
      }
      return { showRecentActivity: row?.value !== "false" };
    });
  });

  ipcMain.handle(channels.update, (event, ...args) => {
    if (!isOperator(event)) return { ok: false, code: "FORBIDDEN" };
    /** @type {unknown[]} */
    const payload = args;
    const [preferences] = payload;
    if (payload.length !== 1 || !isDashboardPreferences(preferences)) {
      return { ok: false, code: "INVALID_ARGUMENT" };
    }

    return withStorage(() => {
      const { showRecentActivity } = preferences;
      getDatabase().prepare(
        "INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      ).run(key, JSON.stringify(showRecentActivity));
      return { showRecentActivity };
    });
  });
}

module.exports = { registerPreferencesHandlers };
