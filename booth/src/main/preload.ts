import { contextBridge, ipcRenderer } from 'electron';
import type { GateAPI } from '../common/ipc';

// Sandboxed preload: only `electron` may be required at runtime, so channel
// names are literals here and the contract is imported as types only.
const gateAPI: GateAPI = {
  'config:get': () => ipcRenderer.invoke('config:get'),
  'gate:claim-code': (code) => ipcRenderer.invoke('gate:claim-code', code),
  'gate:get-status': (code) => ipcRenderer.invoke('gate:get-status', code),
  'gate:get-in-flight': () => ipcRenderer.invoke('gate:get-in-flight'),
  'dslr:start-session': () => ipcRenderer.invoke('dslr:start-session'),
  'dslr:reprint': (count) => ipcRenderer.invoke('dslr:reprint', count),
  'dslr:lock': () => ipcRenderer.invoke('dslr:lock'),
  'dslr:unlock': () => ipcRenderer.invoke('dslr:unlock'),
  'window:minimize': () => ipcRenderer.invoke('window:minimize'),
  'window:show': () => ipcRenderer.invoke('window:show'),
};

contextBridge.exposeInMainWorld('gateAPI', gateAPI);
