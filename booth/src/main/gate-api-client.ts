import type { ClaimCodeResponse, CodeStatusResponse } from '@lunaro-gate/shared';
import { getEnv } from './env';
import type { InFlightResponse } from '../common/ipc';

const REQUEST_TIMEOUT_MS = 10_000;

export class GateApiError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = 'GateApiError';
    this.status = status;
  }
}

async function request<T>(
  path: string,
  guard: (value: unknown) => value is T,
  init?: { method: 'POST'; body: unknown },
): Promise<T> {
  const url = new URL(path, getEnv().GATE_API_BASE_URL);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(url, {
      method: init?.method ?? 'GET',
      headers: init ? { 'Content-Type': 'application/json' } : undefined,
      body: init ? JSON.stringify(init.body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    const reason = error instanceof Error && error.name === 'AbortError' ? 'timed out' : 'network error';
    throw new GateApiError(`Gate API ${path} ${reason}`);
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new GateApiError(`Gate API ${path} returned HTTP ${response.status}`, response.status);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new GateApiError(`Gate API ${path} returned invalid JSON`, response.status);
  }
  if (!guard(body)) {
    throw new GateApiError(`Gate API ${path} returned an unexpected shape`, response.status);
  }
  return body;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isClaimResponse(value: unknown): value is ClaimCodeResponse {
  return isRecord(value) && typeof value['ok'] === 'boolean';
}

function isStatusResponse(value: unknown): value is CodeStatusResponse {
  return (
    isRecord(value) &&
    typeof value['code'] === 'string' &&
    typeof value['status'] === 'string' &&
    typeof value['prints_paid_for'] === 'number' &&
    typeof value['prints_completed'] === 'number'
  );
}

function isInFlightResponse(value: unknown): value is InFlightResponse {
  return isRecord(value) && (typeof value['code'] === 'string' || value['code'] === null);
}

export function claimCode(code: string): Promise<ClaimCodeResponse> {
  return request('/api/codes/claim', isClaimResponse, {
    method: 'POST',
    body: { code, booth_id: getEnv().BOOTH_ID },
  });
}

export function getCodeStatus(code: string): Promise<CodeStatusResponse> {
  return request(`/api/codes/${encodeURIComponent(code)}/status`, isStatusResponse);
}

export function getInFlightCode(): Promise<InFlightResponse> {
  const boothId = encodeURIComponent(getEnv().BOOTH_ID);
  return request(`/api/codes/in-flight?booth_id=${boothId}`, isInFlightResponse);
}
