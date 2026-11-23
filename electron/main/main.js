
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");
const { app, BrowserWindow, dialog, ipcMain, session } = require("electron");
const { openDatabase } = require("./database");
const { registerPreferencesHandlers } = require("./preferences");
const { runStorageCommand } = require("./storage-command");

const useDevServer = !app.isPackaged && process.argv.includes("--dev-server");
const storageArgument = process.argv.indexOf("--storage");
const indexFile = join(app.getAppPath(), "dist", "index.html");
const operatorURL = useDevServer
  ? "http://127.0.0.1:5173/"
  : pathToFileURL(indexFile).href;
let operatorWindow;
let database;

async function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: "#0b0912",
    title: "Vida Nova Church Studio",
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: join(__dirname, "../preload/index.cjs"),
    },
  });
  operatorWindow = win;
  win.on("closed", () => { operatorWindow = undefined; });
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));

  try {
    if (useDevServer) {
      await win.loadURL(operatorURL);
    } else {
      await win.loadFile(indexFile);
    }
  } catch (error) {
    if (win.isDestroyed()) return;

    console.error("Falha ao carregar a interface do Studio.", error);
    const message = useDevServer
      ? "Verifique se o servidor de desenvolvimento está disponível na porta 5173."
      : "O build local não pôde ser carregado. Em uma cópia de desenvolvimento, execute npm run build antes de npm start.";
    dialog.showErrorBox("Vida Nova Church Studio", message);
    app.exit(1);
  }
}

app.whenReady().then(() => {
  if (!app.requestSingleInstanceLock()) {
    if (storageArgument >= 0) console.error("Feche o Studio antes de executar uma operação de armazenamento.");
    app.exit(1);
    return;
  }

  if (storageArgument >= 0) {
    try {
      const result = runStorageCommand(app.getPath("userData"), process.argv.slice(storageArgument + 1));
      console.log(JSON.stringify(result));
      app.exit(0);
    } catch (error) {
      console.error(error.message);
      app.exit(1);
    }
    return;
  }

  session.defaultSession.setPermissionCheckHandler(() => false);
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));

  registerPreferencesHandlers(ipcMain, (event) => {
    const frame = event.senderFrame;
    return !!frame &&
      event.sender === operatorWindow?.webContents &&
      frame === event.sender.mainFrame &&
      frame.url === operatorURL;
  }, () => {
    database ??= openDatabase(join(app.getPath("userData"), "studio.sqlite"));
    return database;
  });

  return createWindow();
});

app.on("will-quit", () => database?.close());

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
