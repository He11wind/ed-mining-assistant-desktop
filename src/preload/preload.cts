import { contextBridge, ipcRenderer } from 'electron';
import type { AppSnapshot } from '../main/types.js';

contextBridge.exposeInMainWorld('edMining', {
  getSnapshot: (): Promise<AppSnapshot | null> => ipcRenderer.invoke('snapshot:get'),
  refresh: (): Promise<AppSnapshot | null> => ipcRenderer.invoke('snapshot:refresh'),
  setSellRange: (value: number): Promise<AppSnapshot | null> => ipcRenderer.invoke('settings:sell-range', value),
  setMiningRange: (value: number): Promise<AppSnapshot | null> => ipcRenderer.invoke('settings:mining-range', value),
  setSpanshRange: (value: number): Promise<AppSnapshot | null> => ipcRenderer.invoke('settings:spansh-range', value),
  refreshSpansh: (): Promise<AppSnapshot | null> => ipcRenderer.invoke('spansh:refresh'),
  startMiningRun: (): Promise<AppSnapshot | null> => ipcRenderer.invoke('run:start'),
  closeMiningRun: (): Promise<AppSnapshot | null> => ipcRenderer.invoke('run:close'),
  exportHistory: (): Promise<{
    ok: boolean;
    csvPath?: string;
    jsonPath?: string;
    error?: string;
  }> => ipcRenderer.invoke('history:export'),
  chooseJournalDirectory: (): Promise<string | null> => ipcRenderer.invoke('settings:choose-journal'),
  updateSettings: (settings: AppSnapshot['settings']): Promise<AppSnapshot | null> => ipcRenderer.invoke('settings:update', settings),
  pruneMarketCache: (): Promise<{
    snapshot: AppSnapshot;
    removed: number;
    kept: number;
  } | null> => ipcRenderer.invoke('cache:prune'),
  copyText: (value: string): Promise<boolean> => ipcRenderer.invoke('clipboard:copy', value),
  getOverlayMode: (): Promise<boolean> => ipcRenderer.invoke('overlay:get'),
  setOverlayMode: (enabled: boolean): Promise<boolean> => ipcRenderer.invoke('overlay:set', enabled),
  getOverlayOpacity: (): Promise<number> => ipcRenderer.invoke('overlay:opacity-get'),
  setOverlayOpacity: (value: number): Promise<number> => ipcRenderer.invoke('overlay:opacity-set', value),
  onOverlayMode: (listener: (enabled: boolean) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, enabled: boolean) => listener(enabled);
    ipcRenderer.on('overlay:changed', handler);
    return () => ipcRenderer.removeListener('overlay:changed', handler);
  },
  onSnapshot: (listener: (snapshot: AppSnapshot) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, snapshot: AppSnapshot) => listener(snapshot);
    ipcRenderer.on('snapshot:update', handler);
    return () => ipcRenderer.removeListener('snapshot:update', handler);
  }
});
