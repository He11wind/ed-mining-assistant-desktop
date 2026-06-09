import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app, BrowserWindow, clipboard, dialog, globalShortcut, ipcMain, screen, shell } from 'electron';
import { DesktopDataService } from './dataService.js';

const sourceDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(sourceDirectory, '..', '..');
const consoleRoot = app.isPackaged
  ? path.join(app.getPath('appData'), 'ED Mining Assistant')
  : path.resolve(projectRoot, '..', 'ed-mining-assistant');
let mainWindow: BrowserWindow | null = null;
let dataService: DesktopDataService | null = null;
let overlayEnabled = false;
let dashboardBounds: Electron.Rectangle | null = null;
let overlayBounds: Electron.Rectangle | null = null;
let overlayOpacity = 0.94;

function overlayPreferencesPath(): string {
  return path.join(app.getPath('userData'), 'overlay-preferences.json');
}

function loadOverlayOpacity(): number {
  try {
    const value = JSON.parse(fs.readFileSync(overlayPreferencesPath(), 'utf8'))?.opacity;
    return normalizeOverlayOpacity(value);
  } catch {
    return 0.94;
  }
}

function normalizeOverlayOpacity(value: unknown): number {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0.94;
  return Math.min(1, Math.max(0.45, numeric));
}

function setOverlayOpacity(value: unknown): number {
  overlayOpacity = normalizeOverlayOpacity(value);
  fs.mkdirSync(path.dirname(overlayPreferencesPath()), { recursive: true });
  fs.writeFileSync(overlayPreferencesPath(), JSON.stringify({ opacity: overlayOpacity }), 'utf8');
  if (overlayEnabled && mainWindow && !mainWindow.isDestroyed()) mainWindow.setOpacity(overlayOpacity);
  return overlayOpacity;
}

function setOverlayMode(enabled: boolean): boolean {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  overlayEnabled = enabled;

  if (enabled) {
    dashboardBounds = mainWindow.getBounds();
    const workArea = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;
    const width = Math.round(Math.min(620, Math.max(400, workArea.width * 0.18)));
    const height = Math.round(Math.min(820, Math.max(520, workArea.height * 0.68)));
    mainWindow.setMinimumSize(360, 440);
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
    mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    mainWindow.setResizable(true);
    mainWindow.setOpacity(overlayOpacity);
    mainWindow.setBounds(overlayBounds ?? {
      x: workArea.x + workArea.width - width - 18,
      y: workArea.y + 18,
      width,
      height
    });
  } else {
    overlayBounds = mainWindow.getBounds();
    mainWindow.setAlwaysOnTop(false);
    mainWindow.setVisibleOnAllWorkspaces(false);
    mainWindow.setOpacity(1);
    mainWindow.setResizable(true);
    mainWindow.setMinimumSize(1080, 720);
    if (dashboardBounds) mainWindow.setBounds(dashboardBounds);
  }

  mainWindow.webContents.send('overlay:changed', overlayEnabled);
  return overlayEnabled;
}

function createWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1440,
    height: 940,
    minWidth: 1080,
    minHeight: 720,
    backgroundColor: '#071014',
    title: 'ED Mining Assistant',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(projectRoot, 'dist', 'preload', 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  void window.loadFile(path.join(projectRoot, 'src', 'renderer', 'index.html'));
  window.on('closed', () => {
    mainWindow = null;
  });
  return window;
}

app.whenReady().then(async () => {
  overlayOpacity = loadOverlayOpacity();
  dataService = new DesktopDataService(projectRoot, consoleRoot);
  mainWindow = createWindow();

  ipcMain.handle('snapshot:get', () => dataService?.getSnapshot() ?? null);
  ipcMain.handle('snapshot:refresh', async () => {
    await dataService?.refresh();
    return dataService?.getSnapshot() ?? null;
  });
  ipcMain.handle('settings:sell-range', async (_event, value: number) => {
    return dataService?.setSellRange(value) ?? null;
  });
  ipcMain.handle('settings:mining-range', async (_event, value: number) => {
    return dataService?.setMiningRange(value) ?? null;
  });
  ipcMain.handle('settings:spansh-range', async (_event, value: number) => {
    return dataService?.setSpanshRange(value) ?? null;
  });
  ipcMain.handle('spansh:refresh', async () => dataService?.refreshSpansh() ?? null);
  ipcMain.handle('run:start', async () => dataService?.startCurrentMiningRun() ?? null);
  ipcMain.handle('run:close', async () => dataService?.closeCurrentMiningRun() ?? null);
  ipcMain.handle('history:export', () => {
    try {
      const exportDirectory = path.join(app.getPath('documents'), 'ED Mining Assistant', 'Exports');
      const result = dataService?.exportHistory(exportDirectory) ?? null;
      if (result) shell.showItemInFolder(result.csvPath);
      return result ? { ok: true, ...result } : { ok: false, error: 'Servizio dati non disponibile.' };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  });
  ipcMain.handle('settings:choose-journal', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openDirectory'],
      title: 'Select Elite Dangerous Journal folder'
    });
    return result.canceled ? null : result.filePaths[0] ?? null;
  });
  ipcMain.handle('settings:update', async (_event, settings) => {
    const launchAtLogin = Boolean(settings?.launchAtLogin);
    app.setLoginItemSettings({
      openAtLogin: launchAtLogin,
      path: process.execPath
    });
    return dataService?.updateSettings({ ...settings, launchAtLogin }) ?? null;
  });
  ipcMain.handle('cache:prune', async () => dataService?.pruneMarketCache() ?? null);
  ipcMain.handle('clipboard:copy', (_event, value: string) => {
    clipboard.writeText(value);
    return clipboard.readText() === value;
  });
  ipcMain.handle('overlay:get', () => overlayEnabled);
  ipcMain.handle('overlay:set', (_event, enabled: boolean) => setOverlayMode(Boolean(enabled)));
  ipcMain.handle('overlay:opacity-get', () => overlayOpacity);
  ipcMain.handle('overlay:opacity-set', (_event, value: number) => setOverlayOpacity(value));

  dataService.subscribe(snapshot => {
    mainWindow?.webContents.send('snapshot:update', snapshot);
  });

  await dataService.start();
  await dataService.updateSettings({
    launchAtLogin: app.getLoginItemSettings().openAtLogin
  });
  globalShortcut.register('CommandOrControl+Shift+O', () => {
    setOverlayMode(!overlayEnabled);
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) mainWindow = createWindow();
  });
});

app.on('window-all-closed', () => {
  dataService?.stop();
  if (process.platform !== 'darwin') app.quit();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
