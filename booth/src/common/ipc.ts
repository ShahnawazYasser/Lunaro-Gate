import type { ClaimCodeResponse, CodeStatusResponse } from '@lunaro-gate/shared';

/** Non-secret runtime config the renderer needs. The DSLRBooth password never leaves main. */
export interface BoothConfig {
  boothId: string;
  pollIntervalMs: number;
  sessionTimeoutMs: number;
}

export interface InFlightResponse {
  code: string | null;
}

/** The IPC contract, keyed by channel name. Used by preload, main handlers and the renderer. */
export interface GateAPI {
  'config:get': () => Promise<BoothConfig>;
  'gate:claim-code': (code: string) => Promise<ClaimCodeResponse>;
  'gate:get-status': (code: string) => Promise<CodeStatusResponse>;
  'gate:get-in-flight': () => Promise<InFlightResponse>;
  'dslr:start-session': () => Promise<void>;
  'dslr:reprint': (count: number) => Promise<void>;
  'dslr:lock': () => Promise<void>;
  'dslr:unlock': () => Promise<void>;
  'window:minimize': () => Promise<void>;
  'window:show': () => Promise<void>;
}

export type GateChannel = keyof GateAPI;
