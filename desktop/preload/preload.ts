import { contextBridge, ipcRenderer } from 'electron';
import type { CostscopeApi } from '../src/types.js';

// The only surface exposed to the renderer. No Node.js modules are available
// in the renderer; every privileged operation goes through a named IPC channel.
const api: CostscopeApi = {
  scan: (options) => ipcRenderer.invoke('costscope:scan', options),
  selectDirectory: () => ipcRenderer.invoke('costscope:select-directory'),
  exportReport: (format) => ipcRenderer.invoke('costscope:export-report', format),
  sources: () => ipcRenderer.invoke('costscope:sources'),
  version: () => ipcRenderer.invoke('costscope:version'),
};

contextBridge.exposeInMainWorld('costscope', api);
