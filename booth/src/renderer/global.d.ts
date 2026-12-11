import type { GateAPI } from '../common/ipc';

declare global {
  interface Window {
    gateAPI: GateAPI;
  }
}

export {};
