
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");
const { app, BrowserWindow, clipboard, dialog, ipcMain, protocol, screen, session, shell } = require("electron");
const { openDatabase } = require("./database");
const { registerPreferencesHandlers, registerAppearanceHandlers } = require("./preferences");
const { registerPresentationHandlers, validId } = require("./presentations");
const { registerMotionHandlers } = require("./motion");
const { registerMediaHandlers, registerMediaProtocol } = require("./media-ipc");
const { registerProjection } = require("./projection");
const { registerBibleHandlers } = require("./bible");
const { registerServiceHandlers } = require("./services");
const { searchMusic } = require("./musicbrainz");
const { createMusicSearch } = require("./music-providers");
const { runStorageCommand } = require("./storage-command");
const { registerStorageHandlers } = require("./storage-ipc");

protocol.registerSchemesAsPrivileged([{ scheme: "vncs-media", privileges: {
  standard: true, secure: true, stream: true, supportFetchAPI: true, corsEnabled: true,
} }]);

const useDevServer = !app.isPackaged && process.argv.includes("--dev-server");
const storageArgument = process.argv.indexOf("--storage");
const indexFile = join(app.getAppPath(), "dist", "index.html");
const preload = join(__dirname, "../preload/index.cjs");
const operatorURL = useDevServer
  ? "http://127.0.0.1:5173/"
  : pathToFileURL(indexFile).href;
let operatorWindow;
let database;

function closeDatabase() {
  database?.close();
  database = undefined;
}

async function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: "#0b0912",
    title: "Vida Nova Church Studio",
    icon: join(app.getAppPath(), "assets/branding/vncs.png"),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload,
    },
  });
  operatorWindow = win;
  win.on("closed", () => { operatorWindow = undefined; app.quit(); });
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
    dialog.showErrorBox("Vida Nova Church Studio",
      `Não foi possível concluir esta etapa. O inimigo está tentando atrapalhar nossa adoração... Verifique as informações e tente novamente.\n\n${message}`);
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

  const isOperator = (event) => {
    const frame = event.senderFrame;
    return !!frame &&
      event.sender === operatorWindow?.webContents &&
      frame === event.sender.mainFrame &&
      frame.url === operatorURL;
  };
  const getDatabase = () => {
    database ??= openDatabase(join(app.getPath("userData"), "studio.sqlite"));
    return database;
  };
  registerPreferencesHandlers(ipcMain, isOperator, getDatabase);
  registerAppearanceHandlers(ipcMain, isOperator, getDatabase);
  registerPresentationHandlers(ipcMain, isOperator, getDatabase);
  registerMotionHandlers(ipcMain, isOperator, getDatabase, validId);
  registerMediaProtocol(protocol, getDatabase, app.getPath("userData"));
  registerBibleHandlers(ipcMain, isOperator);
  ipcMain.handle("lyrics:archive", async (event, ...args) => {
    if (!isOperator(event)) return { ok: false, message: "Importação indisponível nesta janela." };
    if (args.length !== 1) return { ok: false, message: "Arquivo inválido." };
    try {
      const { readLyricsArchive } = require("./lyrics-archive");
      return { ok: true, files: await readLyricsArchive(args[0]) };
    } catch (error) {
      return { ok: false, message: error.message };
    }
  });
  const searchMetadata = createMusicSearch([{ searchMetadata: searchMusic }]);
  registerServiceHandlers(ipcMain, isOperator, getDatabase, searchMetadata);
  ipcMain.handle("songs:search-google", async (event, query) => {
    if (!isOperator(event)) return { ok: false, code: "FORBIDDEN" };
    if (typeof query !== "string" || query.trim().length < 2 || query.length > 120) {
      return { ok: false, code: "INVALID_ARGUMENT" };
    }
    try {
      const url = new URL("https://www.google.com/search");
      url.searchParams.set("q", query.trim());
      await shell.openExternal(url.toString());
      return { ok: true, value: true };
    } catch (error) {
      console.error("Falha ao abrir pesquisa do Google.", error.message);
      return { ok: false, code: "STORAGE_UNAVAILABLE" };
    }
  });
  const projection = registerProjection({ ipcMain, screen, BrowserWindow, operatorURL, getOperator: () => operatorWindow, isOperator, getDatabase, preload });
  registerMediaHandlers(ipcMain, dialog, isOperator, getDatabase, app.getPath("userData"), projection.isMediaLive);
  registerStorageHandlers({ ipcMain, dialog, clipboard, app, isOperator, getDatabase, closeDatabase, isLive: projection.isLive });

  const creation = createWindow();
  projection.positionOperator();
  return creation;
});

app.on("will-quit", closeDatabase);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
