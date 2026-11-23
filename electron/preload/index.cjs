// @ts-check
const { contextBridge, ipcRenderer } = require("electron");

/** @type {import("../../src/shared/ipc/preferences").PreferencesChannels} */
const channels = {
  get: "preferences:dashboard:get",
  update: "preferences:dashboard:update",
};

/** @type {import("../../src/shared/ipc/preferences").StudioApi} */
const studio = {
  preferences: {
    getDashboard: () => ipcRenderer.invoke(channels.get),
    updateDashboard: (preferences) => ipcRenderer.invoke(channels.update, preferences),
  },
};

contextBridge.exposeInMainWorld("studio", studio);
