import { ipcMain, type BrowserWindow } from 'electron';
import { getEnv } from './env';
import * as dslr from './dslrbooth-client';
import * as gate from './gate-api-client';
import type { BoothConfig, GateAPI } from '../common/ipc';

const FULLSCREEN_EXIT_SETTLE_MS = 300;

type Handlers = { [K in keyof GateAPI]: (...args: Parameters<GateAPI[K]>) => ReturnType<GateAPI[K]> };

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function assertCode(code: unknown): string {
  if (typeof code !== 'string' || !/^\d{4}$/.test(code)) throw new Error('Invalid code format');
  return code;
}

export function registerIpcHandlers(mainWindow: BrowserWindow, options: { kiosk: boolean }): void {
  const showWindow = async (): Promise<void> => {
    if (mainWindow.isDestroyed()) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    if (options.kiosk) mainWindow.setKiosk(true);
    else mainWindow.setFullScreen(true);
    mainWindow.show();
    mainWindow.focus();
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
    mainWindow.moveTop();
  };

  const minimizeWindow = async (): Promise<void> => {
    if (mainWindow.isDestroyed()) return;
    mainWindow.setAlwaysOnTop(false);
    // Windows will not reliably minimize a kiosk/fullscreen window, so leave those modes first.
    if (mainWindow.isKiosk()) mainWindow.setKiosk(false);
    if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
    await delay(FULLSCREEN_EXIT_SETTLE_MS);
    mainWindow.minimize();
  };

  const handlers: Handlers = {
    'config:get': async (): Promise<BoothConfig> => {
      const env = getEnv();
      return {
        boothId: env.BOOTH_ID,
        pollIntervalMs: env.POLL_INTERVAL_MS,
        sessionTimeoutMs: env.SESSION_TIMEOUT_MS,
      };
    },
    'gate:claim-code': (code) => gate.claimCode(assertCode(code)),
    'gate:get-status': (code) => gate.getCodeStatus(assertCode(code)),
    'gate:get-in-flight': () => gate.getInFlightCode(),
    'dslr:start-session': () => dslr.startPrintSession(),
    'dslr:reprint': (count) => dslr.reprint(count),
    'dslr:lock': () => dslr.showLockScreen(),
    'dslr:unlock': () => dslr.exitLockScreen(),
    'window:minimize': minimizeWindow,
    'window:show': showWindow,
  };

  // Typed registration of every channel in the contract.
  (Object.keys(handlers) as Array<keyof GateAPI>).forEach((channel) => {
    ipcMain.handle(channel, (_event, ...args: unknown[]) => {
      const handler = handlers[channel] as (...a: unknown[]) => Promise<unknown>;
      return handler(...args);
    });
  });
}
