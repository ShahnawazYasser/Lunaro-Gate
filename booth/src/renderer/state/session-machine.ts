import { useCallback, useEffect, useRef, useState } from 'react';
import type { CodeStatusResponse } from '@lunaro-gate/shared';
import type { BoothConfig } from '../../common/ipc';
import { usePolling } from '../hooks/usePolling';
import type { IdleNotice } from '../screens/IdleScreen';

export type SessionState =
  | { kind: 'BOOTING' }
  | { kind: 'IDLE'; notice: IdleNotice | null }
  | { kind: 'VALIDATING'; code: string }
  | { kind: 'UNLOCKING'; code: string; printsPaidFor: number }
  | { kind: 'STARTING'; code: string; printsPaidFor: number }
  | { kind: 'SESSION_ACTIVE'; code: string; printsPaidFor: number }
  | { kind: 'FINISHING'; code: string; printsPaidFor: number; printsCompleted: number }
  | { kind: 'RECOVERY'; message: string };

const RECOVERY_MESSAGE = 'Something went wrong. Please ask staff for help.';
const RECOVERY_DISPLAY_MS = 10_000;
const PRINT_ACCEPT_DELAY_MS = 2_000;

const DEFAULT_CONFIG: BoothConfig = { boothId: 'default', pollIntervalMs: 2000, sessionTimeoutMs: 300_000 };

const CLAIM_FAILURE_MESSAGES = {
  not_found: 'Invalid code. Try again or ask staff.',
  expired: 'This code has expired. Please ask staff.',
  already_used: 'This code has already been used. Please ask staff.',
} as const;

const NETWORK_MESSAGE = "Can't reach the server. Check the connection or ask staff.";

const api = (): Window['gateAPI'] => window.gateAPI;
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export interface SessionMachine {
  state: SessionState;
  submitCode: (code: string) => void;
}

export function useSessionMachine(): SessionMachine {
  const [state, setState] = useState<SessionState>({ kind: 'BOOTING' });
  const [config, setConfig] = useState<BoothConfig>(DEFAULT_CONFIG);
  const noticeId = useRef(0);

  const toIdle = useCallback((message: string | null): void => {
    noticeId.current += 1;
    setState({ kind: 'IDLE', notice: message ? { id: noticeId.current, message } : null });
  }, []);

  const toRecovery = useCallback((context: string, error: unknown): void => {
    console.error(`[session] ${context}`, error);
    setState({ kind: 'RECOVERY', message: RECOVERY_MESSAGE });
  }, []);

  const submitCode = useCallback((code: string): void => {
    setState((prev) => (prev.kind === 'IDLE' ? { kind: 'VALIDATING', code } : prev));
  }, []);

  // Drives each state's side effects. Transitions only happen at the end of an action.
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const guard = (fn: () => void): void => {
      if (!cancelled) fn();
    };

    const run = async (): Promise<void> => {
      switch (state.kind) {
        case 'BOOTING': {
          let cfg = DEFAULT_CONFIG;
          try {
            cfg = await api()['config:get']();
            guard(() => setConfig(cfg));
          } catch (error) {
            console.error('[session] failed to load config', error);
          }

          // Resume a mid-session code BEFORE locking, so a restart never kills a live session.
          let status: CodeStatusResponse | null = null;
          try {
            const { code } = await api()['gate:get-in-flight']();
            if (code) status = await api()['gate:get-status'](code);
          } catch (error) {
            console.warn('[session] in-flight recovery check failed', error);
          }

          if (status && (status.status === 'claimed' || status.status === 'in_session')) {
            await api()['window:minimize']().catch((e: unknown) => console.warn('[session] minimize failed', e));
            guard(() =>
              setState({ kind: 'SESSION_ACTIVE', code: status.code, printsPaidFor: status.prints_paid_for }),
            );
            return;
          }
          if (status && status.status === 'used') {
            guard(() =>
              setState({
                kind: 'FINISHING',
                code: status.code,
                printsPaidFor: status.prints_paid_for,
                printsCompleted: status.prints_completed,
              }),
            );
            return;
          }

          await api()['dslr:lock']().catch((e: unknown) => console.warn('[session] initial lock failed', e));
          guard(() => toIdle(null));
          return;
        }

        case 'VALIDATING': {
          try {
            const result = await api()['gate:claim-code'](state.code);
            if (result.ok) {
              guard(() =>
                setState({ kind: 'UNLOCKING', code: result.code, printsPaidFor: result.prints_paid_for }),
              );
            } else {
              guard(() => toIdle(CLAIM_FAILURE_MESSAGES[result.reason]));
            }
          } catch (error) {
            console.error('[session] claim request failed', error);
            guard(() => toIdle(NETWORK_MESSAGE));
          }
          return;
        }

        case 'UNLOCKING': {
          try {
            await api()['dslr:unlock']();
            guard(() => setState({ kind: 'STARTING', code: state.code, printsPaidFor: state.printsPaidFor }));
          } catch (error) {
            guard(() => toRecovery(`unlock failed (code ${state.code})`, error));
          }
          return;
        }

        case 'STARTING': {
          try {
            await api()['dslr:start-session']();
            await api()['window:minimize']();
            guard(() =>
              setState({ kind: 'SESSION_ACTIVE', code: state.code, printsPaidFor: state.printsPaidFor }),
            );
          } catch (error) {
            guard(() => toRecovery(`start session failed (code ${state.code})`, error));
          }
          return;
        }

        case 'SESSION_ACTIVE': {
          // Polling is handled by usePolling below; this is the no-'used'-in-time safety net.
          timer = setTimeout(
            () => guard(() => toRecovery(`session timed out (code ${state.code})`, 'no status=used before timeout')),
            config.sessionTimeoutMs,
          );
          return;
        }

        case 'FINISHING': {
          try {
            const diff = state.printsPaidFor - state.printsCompleted;
            if (diff > 0) {
              await api()['dslr:reprint'](diff);
              await sleep(PRINT_ACCEPT_DELAY_MS);
            }
            await api()['dslr:lock']();
            await api()['window:show']();
            guard(() => toIdle(null));
          } catch (error) {
            guard(() => toRecovery(`finishing failed (code ${state.code})`, error));
          }
          return;
        }

        case 'RECOVERY': {
          await api()['dslr:lock']().catch((e: unknown) => console.warn('[session] recovery lock failed', e));
          await api()['window:show']().catch((e: unknown) => console.warn('[session] recovery show failed', e));
          timer = setTimeout(() => guard(() => toIdle(null)), RECOVERY_DISPLAY_MS);
          return;
        }

        case 'IDLE':
          return;
      }
    };

    void run();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [state, config.sessionTimeoutMs, toIdle, toRecovery]);

  // SESSION_ACTIVE: poll the gate API until the code is 'used'.
  const activeCode = state.kind === 'SESSION_ACTIVE' ? state.code : null;
  usePolling(
    async () => {
      if (!activeCode) return;
      const status = await api()['gate:get-status'](activeCode);
      if (status.status === 'used') {
        setState((prev) =>
          prev.kind === 'SESSION_ACTIVE' && prev.code === activeCode
            ? {
                kind: 'FINISHING',
                code: activeCode,
                printsPaidFor: status.prints_paid_for,
                printsCompleted: status.prints_completed,
              }
            : prev,
        );
      } else if (status.status === 'expired' || status.status === 'voided') {
        setState((prev) =>
          prev.kind === 'SESSION_ACTIVE' && prev.code === activeCode
            ? { kind: 'RECOVERY', message: RECOVERY_MESSAGE }
            : prev,
        );
      }
    },
    config.pollIntervalMs,
    activeCode === null,
  );

  return { state, submitCode };
}
