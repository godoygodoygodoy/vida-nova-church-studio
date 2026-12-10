// @ts-check
const { contextBridge, ipcRenderer } = require("electron");

/** @type {import("../../src/shared/ipc/preferences").PreferencesChannels} */
const channels = {
  get: "preferences:dashboard:get",
  update: "preferences:dashboard:update",
};

/** @type {import("../../src/shared/ipc/projection").OutputApi} */
const output = {
  state: () => ipcRenderer.invoke("projection:state"),
  subscribe: (listener) => {
    /** @type {(_event: import("electron").IpcRendererEvent, state: import("../../src/shared/ipc/projection").ProjectionState) => void} */
    const receive = (_event, state) => listener(state);
    ipcRenderer.on("projection:changed", receive);
    return () => { ipcRenderer.removeListener("projection:changed", receive); };
  },
};

/** @type {import("../../src/shared/ipc/lyrics").LyricsOutputApi} */
const lyricsOutput = {
  state: () => ipcRenderer.invoke("lyrics:state"),
  subscribe(listener) {
    /** @type {(_event: import("electron").IpcRendererEvent, state: import("../../src/shared/ipc/lyrics").LyricsSnapshot) => void} */
    const receive = (_event, state) => listener(state);
    ipcRenderer.on("lyrics:changed", receive);
    return () => { ipcRenderer.removeListener("lyrics:changed", receive); };
  },
};

/** @type {import("../../src/shared/ipc/preferences").StudioApi} */
const studio = {
  lyrics: {
    ...lyricsOutput,
    getProjectionPalette: (style) => ipcRenderer.invoke("lyrics:get-projection-palette", style),
    saveProjectionPalette: (style, settings) => ipcRenderer.invoke("lyrics:save-projection-palette", style, settings),
    getSonnetTuning: () => ipcRenderer.invoke("lyrics:get-sonnet-tuning"),
    saveSonnetTuning: (tuning) => ipcRenderer.invoke("lyrics:save-sonnet-tuning", tuning),
    getLumiereTuning: () => ipcRenderer.invoke("lyrics:get-lumiere-tuning"),
    saveLumiereTuning: (tuning) => ipcRenderer.invoke("lyrics:save-lumiere-tuning", tuning),
    getTemperaTuning: () => ipcRenderer.invoke("lyrics:get-tempera-tuning"),
    saveTemperaTuning: (tuning) => ipcRenderer.invoke("lyrics:save-tempera-tuning", tuning),
    getStillTuning: () => ipcRenderer.invoke("lyrics:get-still-tuning"),
    saveStillTuning: (tuning) => ipcRenderer.invoke("lyrics:save-still-tuning", tuning),
    getClassicTuning: () => ipcRenderer.invoke("lyrics:get-classic-tuning"),
    saveClassicTuning: (tuning) => ipcRenderer.invoke("lyrics:save-classic-tuning", tuning),
    getTiltTuning: () => ipcRenderer.invoke("lyrics:get-tilt-tuning"),
    saveTiltTuning: (tuning) => ipcRenderer.invoke("lyrics:save-tilt-tuning", tuning),
    switchVisualizer: (id) => ipcRenderer.invoke("lyrics:visualizer", id),
    archive: (bytes) => ipcRenderer.invoke("lyrics:archive", bytes),
    start: (document, index, visualizer) => ipcRenderer.invoke("lyrics:start", document, index, visualizer),
    jump: (index) => ipcRenderer.invoke("lyrics:jump", index),
    command: (action) => ipcRenderer.invoke("lyrics:command", action),
  },
  storage: {
    info: () => ipcRenderer.invoke("storage:info"),
    backup: () => ipcRenderer.invoke("storage:backup"),
    restore: () => ipcRenderer.invoke("storage:restore"),
    copyReference: (text) => ipcRenderer.invoke("storage:copy-reference", text),
  },
  motion: {
    list: () => ipcRenderer.invoke("motion:list"),
    save: (preset) => ipcRenderer.invoke("motion:save", preset),
    remove: (id) => ipcRenderer.invoke("motion:remove", id),
  },
  songs: {
    list: () => ipcRenderer.invoke("songs:list"),
    save: (song) => ipcRenderer.invoke("songs:save", song),
    remove: (id) => ipcRenderer.invoke("songs:remove", id),
    searchOnline: (query) => ipcRenderer.invoke("songs:search-online", query),
    searchGoogle: (query) => ipcRenderer.invoke("songs:search-google", query),
  },
  services: {
    list: () => ipcRenderer.invoke("services:list"),
    save: (service) => ipcRenderer.invoke("services:save", service),
    remove: (id) => ipcRenderer.invoke("services:remove", id),
  },
  bible: {
    books: () => ipcRenderer.invoke("bible:books"),
    chapter: (book, chapter) => ipcRenderer.invoke("bible:chapter", book, chapter),
    search: (query) => ipcRenderer.invoke("bible:search", query),
  },
  projection: {
    ...output,
    start: (id, index) => ipcRenderer.invoke("projection:start", id, index),
    startSong: (id, index) => ipcRenderer.invoke("projection:start-song", id, index),
    command: (action) => ipcRenderer.invoke("projection:command", action),
    jump: (index) => ipcRenderer.invoke("projection:jump", index),
    monitors: () => ipcRenderer.invoke("projection:monitors"),
    configure: (profile) => ipcRenderer.invoke("projection:configure", profile),
    show: (role) => ipcRenderer.invoke("projection:show", role),
    identify: () => ipcRenderer.invoke("projection:identify"),
  },
  media: {
    list: () => ipcRenderer.invoke("media:list"),
    import: (kind) => ipcRenderer.invoke("media:import", kind),
    organize: (id, kind, name) => ipcRenderer.invoke("media:organize", id, kind, name),
    remove: (id) => ipcRenderer.invoke("media:remove", id),
  },
  presentations: {
    list: () => ipcRenderer.invoke("presentations:list"),
    save: (document) => ipcRenderer.invoke("presentations:save", document),
    remove: (id) => ipcRenderer.invoke("presentations:remove", id),
  },
  preferences: {
    getDashboard: () => ipcRenderer.invoke(channels.get),
    getAppearance: () => ipcRenderer.invoke("preferences:appearance:get"),
    saveAppearance: (value) => ipcRenderer.invoke("preferences:appearance:save", value),
    updateDashboard: (preferences) => ipcRenderer.invoke(channels.update, preferences),
  },
};

if (process.argv.includes("--vncs-output")) contextBridge.exposeInMainWorld("studioOutput", { ...output, lyrics: lyricsOutput });
else contextBridge.exposeInMainWorld("studio", studio);
