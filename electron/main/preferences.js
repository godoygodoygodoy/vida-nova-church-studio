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

/** @param {unknown} value @returns {value is import("../../src/shared/ipc/preferences").Appearance} */
function validAppearance(value) {
  return !!value && typeof value === "object" && Object.keys(value).length === 2 &&
    "mode" in value && typeof value.mode === "string" && ["system", "light", "dark"].includes(value.mode) &&
    "palette" in value && Array.isArray(value.palette) &&
    value.palette.length === 4 && Array.from(value.palette).every((color) => typeof color === "string" && /^#[\da-f]{6}$/i.test(color));
}

/**
 * @param {import("electron").IpcMain} ipcMain
 * @param {(event: import("electron").IpcMainInvokeEvent) => boolean} isOperator
 * @param {() => DatabaseSync} getDatabase
 */
function registerAppearanceHandlers(ipcMain, isOperator, getDatabase) {
  const storageKey = "operator.appearance";
  for (const action of ["get", "save"]) {
    ipcMain.handle(`preferences:appearance:${action}`, (event, ...args) => {
      if (!isOperator(event)) return { ok: false, code: "FORBIDDEN" };
      if (action === "get" ? args.length !== 0 : args.length !== 1 || !validAppearance(args[0])) {
        return { ok: false, code: "INVALID_ARGUMENT" };
      }
      try {
        const db = getDatabase();
        if (action === "save") {
          db.prepare("INSERT INTO preferences VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
            .run(storageKey, JSON.stringify(args[0]));
          return { ok: true, value: args[0] };
        }
        const row = db.prepare("SELECT value FROM preferences WHERE key = ?").get(storageKey);
        const value = row ? JSON.parse(String(row.value)) : null;
        return { ok: true, value: validAppearance(value) ? value : null };
      } catch {
        return { ok: false, code: "STORAGE_UNAVAILABLE" };
      }
    });
  }
}

module.exports = { registerPreferencesHandlers, registerAppearanceHandlers };
