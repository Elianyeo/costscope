import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';

import { detectSources } from '../../src/adapters.js';
import { serializeSafeReport } from '../../src/export.js';
import type { ScanOptions, ScanResponse } from '../src/types.js';

const here = __dirname;
let lastScan: ScanResponse | null = null;

// Scanning and aggregation run off the main thread so a large log set does not
// freeze the window. The renderer only sees a single async IPC response.
function runScanInWorker(options: ScanOptions): Promise<ScanResponse> {
  return new Promise((resolve, reject) => {
    // Absolute path avoids Vite treating the worker as a source entry at build time.
    const worker = new Worker(join(here, 'scan-worker.cjs'), {
      workerData: { options },
      execArgv: [],
    });
    let settled = false;
    const claim = () => {
      if (settled) return false;
      settled = true;
      return true;
    };
    worker.on('message', (message: ScanResponse | { error: string }) => {
      if (!claim()) return;
      void worker.terminate();
      if ('error' in message) reject(new Error(message.error));
      else resolve(message);
    });
    worker.on('error', (error) => {
      if (!claim()) return;
      void worker.terminate();
      reject(error);
    });
    worker.on('exit', (code) => {
      if (!settled && code !== 0) {
        settled = true;
        reject(new Error(`scan worker exited with code ${code}`));
      }
    });
  });
}

function registerIpc() {
  ipcMain.handle('costscope:sources', () => detectSources());
  ipcMain.handle('costscope:version', () => app.getVersion());

  ipcMain.handle('costscope:scan', async (_event, options: ScanOptions = {}) => {
    const response = await runScanInWorker(options);
    lastScan = response;
    return response;
  });

  ipcMain.handle('costscope:select-directory', async () => {
    const picked = await dialog.showOpenDialog({
      title: '选择日志目录',
      properties: ['openDirectory'],
    });
    return picked.canceled ? null : picked.filePaths[0] ?? null;
  });

  ipcMain.handle('costscope:export-report', async (_event, format: 'json' | 'svg' = 'json') => {
    if (!lastScan) throw new Error('请先扫描日志再导出报告');
    const ext = format === 'svg' ? 'svg' : 'json';
    const saved = await dialog.showSaveDialog({
      title: '导出脱敏报告',
      defaultPath: join(app.getPath('documents'), `costscope-report.${ext}`),
      filters: [{ name: ext.toUpperCase(), extensions: [ext] }],
    });
    if (saved.canceled) return null;
    const content = serializeSafeReport(lastScan.result, lastScan.meta, format);
    writeFileSync(saved.filePath, content, 'utf8');
    return saved.filePath;
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1080,
    height: 760,
    minWidth: 780,
    minHeight: 560,
    title: 'costscope',
    webPreferences: {
      preload: join(here, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
  });
  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  if (app.isPackaged) {
    win.loadFile(join(here, '../renderer/index.html'));
  } else {
    win.loadURL(process.env.COSTSCOPE_DEV_SERVER_URL ?? 'http://localhost:5173');
  }
}

app.whenReady().then(() => {
  registerIpc();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
