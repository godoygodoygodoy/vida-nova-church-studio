const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { randomUUID } = require("node:crypto");
const { test } = require("node:test");
const { openDatabase } = require("../electron/main/database");
const { registerPresentationHandlers } = require("../electron/main/presentations");
const { registerProjection } = require("../electron/main/projection");

test("a disconnected telão pauses advance and reconnects without losing the slide", () => {
  const db = openDatabase(":memory:");
  const screen = new EventEmitter();
  const display = (id) => {
    const bounds = { x: id * 800, y: 0, width: 800, height: 600 };
    return { id, bounds, workArea: bounds, scaleFactor: 1, label: `Monitor ${id}` };
  };
  let displays = [display(1), display(2), display(3)];
  const createdWindows = [];
  screen.getAllDisplays = () => displays;
  screen.getPrimaryDisplay = () => displays[0];
  class TestWindow extends EventEmitter {
    constructor(options) {
      super();
      this.bounds = options;
      this.loads = 0;
      createdWindows.push(this);
      this.webContents = new EventEmitter();
      this.webContents.mainFrame = {};
      this.webContents.send = () => {};
      this.webContents.isDestroyed = () => false;
      this.webContents.setWindowOpenHandler = () => {};
    }
    getBounds() { return this.bounds; }
    setBounds(bounds) { this.bounds = bounds; }
    setFullScreen() {}
    isDestroyed() { return false; }
    close() { this.emit("closed"); }
    async loadURL(url) { this.loads++; this.webContents.mainFrame.url = url; }
  }
  const operator = new TestWindow(displays[0].bounds);
  const handlers = new Map();
  const ipcMain = { handle: (channel, handler) => handlers.set(channel, handler) };
  const isOperator = (event) => event === "operator";
  const getDatabase = () => db;
  const invoke = (channel, ...args) => handlers.get(channel)("operator", ...args);
  try {
    registerPresentationHandlers(ipcMain, isOperator, getDatabase);
    registerProjection({ ipcMain, screen, BrowserWindow: TestWindow, getOperator: () => operator,
      operatorURL: "file:///dist/index.html", isOperator, getDatabase, preload: "preload" });
    const profile = invoke("projection:monitors").value.profile;
    assert.equal(invoke("projection:configure", { ...profile, operator: 1, screen: 2, stage: 3 }).ok, true);
    const slide = {
      id: randomUUID(), text: "Slide", background: "#080808", color: "#ffffff", font: "Arial", size: 60,
      weight: 600, align: "center", vertical: "center", spacing: 0, lineHeight: 1.2, margin: 8,
      opacity: 1, mediaId: null, advance: "inherit", duration: 5000, transition: "cut",
    };
    const id = randomUUID();
    assert.equal(invoke("presentations:save", { id, version: 1, title: "Teste", mode: "automatic", interval: 5000,
      slides: [slide, { ...slide, id: randomUUID() }] }).ok, true);
    assert.deepEqual(invoke("projection:start", id, 0).value.outputs, ["screen", "stage"]);
    displays = [display(1), display(3)];
    screen.emit("display-removed");
    let state = invoke("projection:state").value;
    assert.deepEqual(state.outputs, ["stage"]);
    assert.equal(state.paused, true);
    assert.equal(state.current.id, slide.id);
    displays = [display(1), display(2), display(3)];
    screen.emit("display-added");
    state = invoke("projection:state").value;
    assert.deepEqual([...state.outputs].sort(), ["screen", "stage"]);
    assert.equal(state.paused, true);
    assert.equal(state.current.id, slide.id);

    // Resolution, scale and rotation changes must reapply the assigned output bounds.
    const resized = display(2);
    resized.bounds = { x: 900, y: 40, width: 1600, height: 900 };
    resized.workArea = resized.bounds;
    resized.scaleFactor = 1.5;
    displays = [display(1), resized, display(3)];
    screen.emit("display-metrics-changed", resized, ["bounds", "scaleFactor"]);
    const screenWindow = createdWindows.find((window) => window.bounds.x === 900);
    assert.ok(screenWindow, "telão reposicionado após alteração das métricas do monitor");
    assert.deepEqual(screenWindow.bounds, resized.bounds);

    invoke("projection:command", "resume");
    const beforeCrash = screenWindow.loads;
    screenWindow.webContents.emit("render-process-gone", {}, { reason: "crashed" });
    assert.equal(screenWindow.loads, beforeCrash + 1);
    const outputFrame = screenWindow.webContents.mainFrame;
    const resubscribed = handlers.get("projection:state")({ sender: screenWindow.webContents, senderFrame: outputFrame });
    assert.equal(resubscribed.value.current.id, slide.id);
    assert.equal(resubscribed.value.paused, true);
    screenWindow.webContents.emit("render-process-gone", {}, { reason: "crashed" });
    assert.deepEqual(invoke("projection:state").value.outputs, ["stage"]);
    assert.equal(invoke("projection:state").value.current.id, slide.id);
    assert.ok(invoke("projection:show", "screen").value.outputs.includes("screen"));

    assert.equal(handlers.get("projection:command")("output", "next").code, "FORBIDDEN");
    invoke("projection:command", "stop");
  } finally { db.close(); }
});
