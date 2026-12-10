const { createLyricsSession, validLyrics } = require("./lyrics-session");
const { createLiveSession } = require("./live-session");
const { validId, validDocument } = require("./presentations");
const { randomUUID } = require("node:crypto");
const { validSong } = require("./services");

const defaultShortcuts = { next: "PageDown", previous: "PageUp", togglePause: " ", black: "b", stop: "Escape", start: "F8", selectContent: "F9" };
const defaults = {
  screen: null, stage: null, operator: null, stageBackground: "#080808", stageNext: true,
  stageIdleText: "", shortcuts: defaultShortcuts,
};
const roles = ["screen", "stage"];
const commandNames = ["next", "previous", "pause", "resume", "black", "stop"];
const profileKey = "projection.profile";

function registerProjection({ ipcMain, screen, BrowserWindow, operatorURL, getOperator, isOperator, getDatabase, preload }) {
  const windows = new Map();
  const requested = new Set();
  function profile() {
    const row = getDatabase().prepare("SELECT value FROM preferences WHERE key = ?").get(profileKey);
    return row ? { ...defaults, ...JSON.parse(row.value) } : defaults;
  }
  function state() {
    const settings = profile();
    return { ...live.state(), outputs: [...windows.keys()], stageBackground: settings.stageBackground,
      stageNext: settings.stageNext, stageIdleText: settings.stageIdleText, shortcuts: settings.shortcuts };
  }
  function send(channel, snapshot) {
    for (const window of [getOperator(), ...windows.values()]) {
      if (window && !window.isDestroyed() && !window.webContents.isDestroyed()) {
        window.webContents.send(channel, snapshot);
      }
    }
  }
  const broadcast = () => send("projection:changed", state());
  const live = createLiveSession(broadcast);
  const lyrics = createLyricsSession((snapshot) => send("lyrics:changed", snapshot));
  function pauseOutput() {
    live.command("pause");
    lyrics.command("pause");
  }
  function isOutput(event) {
    const frame = event.senderFrame;
    return !!frame && frame === event.sender.mainFrame && roles.some((role) =>
      windows.get(role)?.webContents === event.sender && frame.url === `${operatorURL}#output-${role}`);
  }
  function show(role, allowWindowed) {
    const display = screen.getAllDisplays().find((item) => item.id === profile()[role]);
    if (!display && !allowWindowed) return;
    const existing = windows.get(role);
    if (existing) {
      if (display) {
        existing.setFullScreen(false);
        existing.setBounds(display.bounds);
        existing.setFullScreen(true);
      }
      return;
    }
    const window = new BrowserWindow({
      ...(display ? display.bounds : { width: 900, height: 550 }),
      title: role === "screen" ? "VNCS · Telão" : "VNCS · Retorno",
      fullscreen: !!display, autoHideMenuBar: true, backgroundColor: "#000000",
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload, autoplayPolicy: "no-user-gesture-required",
        additionalArguments: ["--vncs-output"] },
    });
    windows.set(role, window);
    const url = `${operatorURL}#output-${role}`;
    let recovered = false;
    function loadOutput() {
      void window.loadURL(url).catch((error) => {
        if (windows.get(role) !== window || window.isDestroyed() || error.code === "ERR_ABORTED") return;
        console.error("Falha ao abrir saída de projeção.", error);
        window.close();
      });
    }
    window.webContents.on("will-navigate", (event) => event.preventDefault());
    window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    window.webContents.on("render-process-gone", (_event, details) => {
      if (windows.get(role) !== window || window.isDestroyed() || details.reason === "clean-exit") return;
      if (role === "screen") pauseOutput();
      if (recovered) {
        window.close();
        return;
      }
      recovered = true;
      loadOutput();
    });
    window.on("closed", () => {
      if (windows.get(role) !== window) return;
      windows.delete(role);
      requested.delete(role);
      broadcast();
    });
    loadOutput();
    broadcast();
  }
  function topology() {
    const displays = screen.getAllDisplays();
    const settings = profile();
    const operator = getOperator();
    if (operator && !operator.isDestroyed()) {
      const bounds = operator.getBounds();
      const visible = displays.some(({ workArea }) => bounds.x < workArea.x + workArea.width &&
        bounds.y < workArea.y + workArea.height && bounds.x + bounds.width > workArea.x &&
        bounds.y + bounds.height > workArea.y);
      if (!visible) operator.setBounds(screen.getPrimaryDisplay().workArea);
    }
    for (const role of requested) {
      if (!displays.some((item) => item.id === settings[role]) && settings[role] !== null) {
        const window = windows.get(role);
        if (window) {
          windows.delete(role);
          window.close();
          if (role === "screen") pauseOutput();
        }
      } else if (settings[role] !== null) {
        // Reapply the current display bounds after resolution, scale or rotation changes.
        // Electron reports these changes separately from display-added/display-removed.
        show(role, false);
      }
    }
    broadcast();
  }
  function updateTopology() {
    try { topology(); }
    catch (error) { console.error("Falha ao detectar alteração de monitores.", error); }
  }
  screen.on("display-added", updateTopology);
  screen.on("display-removed", updateTopology);
  screen.on("display-metrics-changed", updateTopology);

  function register(name, check, run, outputAllowed = false, scope = "projection") {
    ipcMain.handle(`${scope}:${name}`, (event, ...args) => {
      if (!isOperator(event) && !(outputAllowed && isOutput(event))) return { ok: false, code: "FORBIDDEN" };
      if (!check(args)) return { ok: false, code: "INVALID_ARGUMENT" };
      try {
        return { ok: true, value: run(...args) };
      } catch (error) {
        console.error("Falha na operação de projeção.", error);
        return { ok: false, code: "STORAGE_UNAVAILABLE" };
      }
    });
  }
  const empty = (args) => args.length === 0;
  register("state", empty, state, true);
  const validIndex = (index) => Number.isSafeInteger(index) && index >= 0;
  const lyricChannel = (name, check, run, outputAllowed = false) =>
    register(name, check, run, outputAllowed, "lyrics");
  lyricChannel("state", empty, lyrics.state, true);
  const tuningKey = "motion.sonnet.tuning";
  const validTuning = (value) => value !== null && typeof value === "object" &&
    Object.keys(value).length === 4 && typeof value.enableTransitions === "boolean" &&
    [value.cameraIntensity, value.typographyMotion, value.mgDensity].every((number) =>
      Number.isFinite(number) && number >= 0 && number <= 2);
  const lumiereKey = "motion.lumiere.tuning";
  const validLumiere = (value) => value !== null && typeof value === "object" && Object.keys(value).length === 3 &&
    [[value.lightIntensity, 0.3, 2], [value.fogDensity, 0, 2], [value.darkField, 0, 1]].every(([number, min, max]) =>
      Number.isFinite(number) && number >= min && number <= max);
  function readTuning(key = tuningKey, validate = validTuning) {
    const row = getDatabase().prepare("SELECT value FROM preferences WHERE key = ?").get(key);
    const tuning = row ? JSON.parse(row.value) : null;
    return validate(tuning) ? tuning : null;
  }
  lyricChannel("get-sonnet-tuning", empty, readTuning);
  lyricChannel("save-sonnet-tuning", (args) => args.length === 1 && (args[0] === null || validTuning(args[0])), (tuning) => {
    getDatabase().prepare("INSERT INTO preferences VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
      .run(tuningKey, JSON.stringify(tuning));
    lyrics.tune(tuning ?? undefined);
    return tuning;
  });
  lyricChannel("get-lumiere-tuning", empty, () => readTuning(lumiereKey, validLumiere));
  lyricChannel("save-lumiere-tuning", (args) => args.length === 1 && (args[0] === null || validLumiere(args[0])), (tuning) => {
    getDatabase().prepare("INSERT INTO preferences VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
      .run(lumiereKey, JSON.stringify(tuning));
    lyrics.tune(tuning ?? undefined, "lumiere");
    return tuning;
  });
  const temperaKey = "motion.tempera.tuning";
  const validTempera = (value) => value !== null && typeof value === "object" && Object.keys(value).length === 4 &&
    typeof value.enableTransitions === "boolean" && typeof value.showCornerMarks === "boolean" &&
    [value.cameraIntensity, value.glyphMotion].every((number) => Number.isFinite(number) && number >= 0 && number <= 2);
  lyricChannel("get-tempera-tuning", empty, () => readTuning(temperaKey, validTempera));
  lyricChannel("save-tempera-tuning", (args) => args.length === 1 && (args[0] === null || validTempera(args[0])), (tuning) => {
    getDatabase().prepare("INSERT INTO preferences VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
      .run(temperaKey, JSON.stringify(tuning));
    lyrics.tune(tuning ?? undefined, "tempera");
    return tuning;
  });
  const stillKey = "motion.still.tuning";
  const validStill = (value) => value !== null && typeof value === "object" && Object.keys(value).length === 3 &&
    typeof value.hideTranslationSubtitle === "boolean" &&
    [value.lyricsFontScale, value.subtitleFontScale].every((number) => Number.isFinite(number) && number >= 0.5 && number <= 2);
  lyricChannel("get-still-tuning", empty, () => readTuning(stillKey, validStill));
  lyricChannel("save-still-tuning", (args) => args.length === 1 && (args[0] === null || validStill(args[0])), (tuning) => {
    getDatabase().prepare("INSERT INTO preferences VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
      .run(stillKey, JSON.stringify(tuning));
    lyrics.tune(tuning ?? undefined, "still");
    return tuning;
  });
  const classicKey = "motion.classic.tuning";
  const validClassic = (value) => value !== null && typeof value === "object" && Object.keys(value).length === 3 &&
    typeof value.enableWordRotation === "boolean" &&
    [value.breathingFloatMultiplier, value.wordSpacing].every((number) => Number.isFinite(number) && number >= 0 && number <= 2);
  lyricChannel("get-classic-tuning", empty, () => readTuning(classicKey, validClassic));
  lyricChannel("save-classic-tuning", (args) => args.length === 1 && (args[0] === null || validClassic(args[0])), (tuning) => {
    getDatabase().prepare("INSERT INTO preferences VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
      .run(classicKey, JSON.stringify(tuning));
    lyrics.tune(tuning ?? undefined, "classic");
    return tuning;
  });
  const tiltKey = "motion.tilt.tuning";
  const validTilt = (value) => value !== null && typeof value === "object" && Object.keys(value).length === 3 &&
    ["default", "swap", "accentAll", "primaryAll"].includes(value.colorScheme) &&
    [value.splitProbability, value.tiltStyleProbability].every((number) => Number.isFinite(number) && number >= 0 && number <= 1);
  lyricChannel("get-tilt-tuning", empty, () => readTuning(tiltKey, validTilt));
  lyricChannel("save-tilt-tuning", (args) => args.length === 1 && (args[0] === null || validTilt(args[0])), (tuning) => {
    getDatabase().prepare("INSERT INTO preferences VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
      .run(tiltKey, JSON.stringify(tuning));
    lyrics.tune(tuning ?? undefined, "tilt");
    return tuning;
  });
  const isVisualizer = (value) => ["sonnet", "lumiere", "tempera", "still", "classic", "tilt"].includes(value);
  const paletteKey = (style) => `projection.palette.${style}`;
  const validColors = (value) => value !== null && typeof value === "object" && Object.keys(value).length === 4 &&
    ["backgroundColor", "primaryColor", "secondaryColor", "accentColor"].every((key) =>
      typeof value[key] === "string" && /^#[0-9a-f]{6}$/i.test(value[key]));
  const validPalettes = (value) => value !== null && typeof value === "object" && Object.keys(value).length === 2 &&
    (value.active === null || validColors(value.active)) && Array.isArray(value.saved) && value.saved.length <= 32 &&
    [...value.saved].every((entry) => entry && typeof entry === "object" && Object.keys(entry).length === 2 &&
      typeof entry.name === "string" && entry.name.trim() === entry.name && entry.name.length > 0 && entry.name.length <= 48 &&
      validColors(entry.colors)) && new Set(value.saved.map((entry) => entry.name)).size === value.saved.length;
  function readPalette(style) {
    return readTuning(paletteKey(style), validPalettes) ?? { active: null, saved: [] };
  }
  lyricChannel("get-projection-palette", (args) => args.length === 1 && isVisualizer(args[0]), readPalette);
  lyricChannel("save-projection-palette", (args) => args.length === 2 && isVisualizer(args[0]) && validPalettes(args[1]), (style, settings) => {
    getDatabase().prepare("INSERT INTO preferences VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
      .run(paletteKey(style), JSON.stringify(settings));
    lyrics.recolor(style, settings.active ?? undefined);
    return settings;
  });
  function visualizerTuning(id) {
    if (id === "tilt") return readTuning(tiltKey, validTilt) ?? undefined;
    if (id === "classic") return readTuning(classicKey, validClassic) ?? undefined;
    if (id === "still") return readTuning(stillKey, validStill) ?? undefined;
    if (id === "tempera") return readTuning(temperaKey, validTempera) ?? undefined;
    if (id === "lumiere") return readTuning(lumiereKey, validLumiere) ?? undefined;
    return readTuning() ?? undefined;
  }
  lyricChannel("visualizer", (args) => args.length === 1 && isVisualizer(args[0]), (id) =>
    lyrics.switchVisualizer(id, visualizerTuning(id), readPalette(id).active ?? undefined));
  lyricChannel("start", ([document, index, visualizer = "sonnet", ...extra]) =>
    !extra.length && isVisualizer(visualizer) && validIndex(index) && validLyrics(document) && index < document.lines.length,
  (document, index, visualizer = "sonnet") => {
    live.command("stop");
    const snapshot = lyrics.start(document, index, visualizerTuning(visualizer), visualizer, readPalette(visualizer).active ?? undefined);
    requested.add("screen");
    show("screen", profile().screen === null);
    if (profile().stage !== null) {
      requested.add("stage");
      show("stage", false);
    }
    return snapshot;
  });
  lyricChannel("command", (args) => args.length === 1 && commandNames.includes(args[0]), lyrics.command);
  lyricChannel("jump", (args) => args.length === 1 && validIndex(args[0]), lyrics.jump);
  const validStart = (args) => args.length === 2 && validId(args[0]) && Number.isSafeInteger(args[1]) && args[1] >= 0;
  function publish(document, index) {
    if (!live.start(document, index)) throw new Error("Slide indisponível.");
    lyrics.command("stop");
    for (const role of roles) {
      if (profile()[role] !== null) {
        requested.add(role);
        show(role, false);
      }
    }
    return state();
  }
  register("start", validStart, (id, index) => {
    const row = getDatabase().prepare("SELECT document FROM presentations WHERE id = ?").get(id);
    const document = row && JSON.parse(row.document);
    if (!validDocument(document)) throw new Error("Apresentação indisponível.");
    return publish(document, index);
  });
  register("start-song", validStart, (id, index) => {
    const db = getDatabase();
    const row = db.prepare("SELECT document FROM songs WHERE id = ?").get(id);
    const song = row && JSON.parse(row.document);
    if (!validSong(song)) throw new Error("Música indisponível.");
    const slides = [];
    const sections = [];
    for (const section of song.sections) {
      if (!section.slides.length) continue;
      sections.push({ name: section.name, index: slides.length });
      for (const [position, text] of section.slides.entries()) slides.push({
        id: randomUUID(), text, section: section.name, background: "#161022", color: "#ffffff",
        font: "Arial", size: 68, weight: 600, align: "center", vertical: "center",
        spacing: 0, lineHeight: 1.2, margin: 8, opacity: 1, mediaId: null,
        advance: section.timing?.[position]?.advance ?? "inherit",
        duration: section.timing?.[position]?.duration ?? song.interval, transition: "cut",
      });
    }
    const snapshot = publish({ ...song, sections, slides }, index);
    db.prepare("UPDATE songs SET used_at = ? WHERE id = ?").run(new Date().toISOString(), id);
    return snapshot;
  });
  register("command", (args) => args.length === 1 && commandNames.includes(args[0]), (command) => {
    live.command(command);
    return state();
  });
  register("jump", (args) => args.length === 1 && Number.isSafeInteger(args[0]) && args[0] >= 0, (index) => {
    live.jump(index);
    return state();
  });
  register("monitors", empty, () => ({
    monitors: screen.getAllDisplays().map(({ id, label, bounds, scaleFactor }) =>
      ({ id, label, width: bounds.width, height: bounds.height, scale: scaleFactor })),
    profile: profile(),
  }));
  register("configure", (args) => {
    const p = args[0];
    if (args.length !== 1 || !p || typeof p.stageNext !== "boolean" ||
        typeof p.stageBackground !== "string" || !/^#[\da-f]{6}$/i.test(p.stageBackground) ||
        typeof p.stageIdleText !== "string" || p.stageIdleText.length > 140 || !p.shortcuts ||
        typeof p.shortcuts !== "object" || Object.keys(p.shortcuts).length !== Object.keys(defaultShortcuts).length) return false;
    const shortcuts = Object.keys(defaultShortcuts).map((action) => p.shortcuts[action]);
    if (new Set(shortcuts).size !== shortcuts.length ||
        !shortcuts.every((key) => typeof key === "string" && /^(?:[a-z0-9 ]|F(?:[6-9]|10)|Page(?:Up|Down)|Arrow(?:Left|Right)|Escape)$/.test(key))) {
      return false;
    }
    const ids = [p.operator, p.screen, p.stage].filter((value) => value !== null);
    const available = screen.getAllDisplays();
    return new Set(ids).size === ids.length && ids.every((id) => available.some((item) => item.id === id));
  }, (p) => {
    const settings = { operator: p.operator, screen: p.screen, stage: p.stage,
      stageNext: p.stageNext, stageBackground: p.stageBackground, stageIdleText: p.stageIdleText, shortcuts: p.shortcuts };
    getDatabase().prepare(`INSERT INTO preferences VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value`).run(profileKey, JSON.stringify(settings));
    const operator = screen.getAllDisplays().find((item) => item.id === settings.operator);
    if (operator) getOperator()?.setBounds(operator.workArea);
    for (const role of [...windows.keys()]) {
      if (settings[role] !== null) show(role, false);
      else windows.get(role).close();
    }
    topology();
    return settings;
  });
  register("show", (args) => args.length === 1 && roles.includes(args[0]), (role) => {
    requested.add(role);
    show(role, true);
    return state();
  });
  register("identify", empty, () => {
    screen.getAllDisplays().forEach(({ bounds }, index) => {
      const window = new BrowserWindow({
        x: bounds.x + 30, y: bounds.y + 30, width: 280, height: 150, frame: false,
        alwaysOnTop: true, focusable: false, skipTaskbar: true, backgroundColor: "#161022",
        webPreferences: { sandbox: true, nodeIntegration: false, contextIsolation: true },
      });
      void window.loadURL(`${operatorURL}#identify-${index + 1}`).catch(() => window.close());
      setTimeout(() => { if (!window.isDestroyed()) window.close(); }, 3000).unref();
    });
    return true;
  });
  return {
    isLive: () => !!(live.state().current || lyrics.state().active),
    isMediaLive: live.usesMedia,
    positionOperator: () => {
      try {
        const display = screen.getAllDisplays().find((item) => item.id === profile().operator);
        if (display) getOperator()?.setBounds(display.workArea);
      } catch (error) { console.error("Não foi possível recuperar a posição do operador.", error); }
    },
  };
}

module.exports = { registerProjection };
