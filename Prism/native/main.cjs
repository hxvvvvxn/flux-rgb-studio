"use strict";
const {
  app,
  BrowserWindow,
  Tray,
  Menu,
  dialog,
  desktopCapturer,
  ipcMain,
  session,
} = require("electron");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");
const { execFile } = require("node:child_process");
const home = join(__dirname, "Prism.html"),
  url = pathToFileURL(home).href;
let win,
  tray,
  closing = false;
const trusted = (wc) =>
  !!win && !win.isDestroyed() && wc === win.webContents && wc.getURL() === url;
function reveal() {
  if (!win || win.isDestroyed()) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}
function finish() {
  if (closing) return;
  closing = true;
  win.webContents.send("prism:exit");
  setTimeout(() => app.quit(), 2500);
}
function permissions() {
  const ses = session.defaultSession;
  const vendor = (d) =>
    [0x3854, 0x306f].includes(d.vendorId) &&
    !/dongle|receiver|2\.4g/i.test(d.name || "");
  ses.setPermissionCheckHandler(
    (wc, p) =>
      trusted(wc) &&
      ["hid", "display-capture", "clipboard-sanitized-write"].includes(p),
  );
  ses.setPermissionRequestHandler((wc, p, cb) =>
    cb(
      trusted(wc) &&
        ["hid", "display-capture", "clipboard-sanitized-write"].includes(p),
    ),
  );

  ses.on("select-hid-device", async (e, { deviceList, frame }, cb) => {
    e.preventDefault();
    const devices = deviceList.filter(vendor);
    if (
      !trusted(win.webContents) ||
      frame !== win.webContents.mainFrame ||
      !devices.length
    ) {
      cb("");
      return;
    }
    const names = devices.map(
      (d) =>
        (d.name || "MelGeek") +
        " · " +
        d.productId.toString(16).padStart(4, "0"),
    );
    const result = await dialog
      .showMessageBox(win, {
        message: "Выберите USB-клавиатуру",
        buttons: [...names, "Отмена"],
        cancelId: names.length,
        noLink: true,
      })
      .catch(() => ({}));
    cb(devices[result.response]?.deviceId || "");
  });
  ses.setDisplayMediaRequestHandler(async (req, cb) => {
    if (
      !trusted(win.webContents) ||
      req.frame !== win.webContents.mainFrame ||
      !req.userGesture
    )
      return cb({});
    try {
      const screens = await desktopCapturer.getSources({
        types: ["screen"],
        thumbnailSize: { width: 0, height: 0 },
      });
      if (!screens.length) return cb({});
      const buttons = screens.map((s, i) => "Экран " + (i + 1));
      const { response } = await dialog.showMessageBox(win, {
        message: req.audioRequested
          ? "Включить анализ звука компьютера?"
          : "Синхронизировать цвета экрана?",
        detail: req.audioRequested
          ? "PRISM получает системный звук через выбор экрана. Видеодорожка отключится сразу. Запись не ведётся."
          : "Цвета обрабатываются локально до остановки синхронизации. Переключение на другое окно не останавливает анализ.",
        buttons: [...buttons, "Отмена"],
        cancelId: screens.length,
        noLink: true,
      });
      if (!screens[response]) return cb({});
      cb({
        video: screens[response],
        ...(req.audioRequested ? { audio: "loopback" } : {}),
      });
    } catch {
      cb({});
    }
  });
}
function start() {
  Menu.setApplicationMenu(null);
  // The first entry of PRISM's multi-resolution ICO is a 256px PNG.
  const ico = require("node:fs").readFileSync(join(__dirname, "prism.ico"));
  const offset = ico.readUInt32LE(18);
  const icon = require("electron").nativeImage.createFromBuffer(
    ico.subarray(offset, offset + ico.readUInt32LE(14)),
  );
  win = new BrowserWindow({
    width: 1490,
    height: 940,
    minWidth: 1000,
    minHeight: 660,
    show: false,
    backgroundColor: "#191a1d",
    icon,
    webPreferences: {
      preload: join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      backgroundThrottling: false,
      webSecurity: true,
    },
  });
  permissions();
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  win.webContents.on("will-attach-webview", (e) => e.preventDefault());
  win.webContents.on("render-process-gone", () => {
    closing = true;
    app.quit();
  });
  win.once("ready-to-show", () => {
    win.maximize();
    win.show();
  });
  win.on("close", (e) => {
    if (!closing) {
      e.preventDefault();
      finish();
    }
  });
  tray = new Tray(icon);
  tray.setToolTip("PRISM RGB Studio");
  tray.on("click", reveal);
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "Открыть PRISM", click: reveal },
      {
        label: "Остановить синхронизацию",
        click: () => win.webContents.send("prism:stop"),
      },
      { type: "separator" },
      { label: "Выйти", click: finish },
    ]),
  );
  ipcMain.on("prism:tray", (e) => {
    if (trusted(e.sender)) win.hide();
  });
  ipcMain.on("prism:closed", (e) => {
    if (closing && trusted(e.sender)) app.quit();
  });
  ipcMain.handle("prism:foreground", (e) => {
    if (!trusted(e.sender)) return "";
    return new Promise((resolve) =>
      execFile(
        join(__dirname, "foreground.exe"),
        [],
        { windowsHide: true, timeout: 1400, maxBuffer: 2048 },
        (err, out) => resolve(err ? "" : out.trim()),
      ),
    );
  });
  win.loadFile(home);
}
if (app.requestSingleInstanceLock()) {
  app.on("second-instance", reveal);
  app.on("window-all-closed", () => app.quit());
  app.whenReady().then(start);
} else app.quit();
