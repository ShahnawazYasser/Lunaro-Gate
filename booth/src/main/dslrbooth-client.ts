import { getEnv } from './env';

const REQUEST_TIMEOUT_MS = 10_000;

export class DslrBoothError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DslrBoothError';
  }
}

interface DslrBoothResponse {
  IsSuccessful: boolean;
  ErrorMessage: string | null;
}

function isDslrBoothResponse(value: unknown): value is DslrBoothResponse {
  if (typeof value !== 'object' || value === null) return false;
  return typeof (value as Record<string, unknown>)['IsSuccessful'] === 'boolean';
}

/**
 * GET against the DSLRBooth API. The password is appended here and is never
 * included in thrown errors or logs.
 */
async function call(endpoint: string, params: Record<string, string> = {}): Promise<void> {
  const env = getEnv();
  const url = new URL(endpoint, env.DSLRBOOTH_API_URL);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  url.searchParams.set('password', env.DSLRBOOTH_API_PASSWORD);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(url, { method: 'GET', signal: controller.signal });
  } catch (error) {
    const reason = error instanceof Error && error.name === 'AbortError' ? 'timed out' : 'unreachable';
    throw new DslrBoothError(`DSLRBooth ${endpoint} ${reason}`);
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new DslrBoothError(`DSLRBooth ${endpoint} returned HTTP ${response.status}`);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new DslrBoothError(`DSLRBooth ${endpoint} returned a non-JSON response`);
  }

  if (!isDslrBoothResponse(body)) {
    throw new DslrBoothError(`DSLRBooth ${endpoint} returned an unexpected response`);
  }
  if (!body.IsSuccessful) {
    throw new DslrBoothError(body.ErrorMessage ?? `DSLRBooth ${endpoint} failed`);
  }
}

export function startPrintSession(): Promise<void> {
  return call('/api/start', { mode: 'print' });
}

export function reprint(count: number): Promise<void> {
  if (!Number.isInteger(count) || count < 1 || count > 10) {
    throw new DslrBoothError(`Invalid reprint count: ${count}`);
  }
  return call('/api/print', { count: String(count) });
}

export function showLockScreen(): Promise<void> {
  return call('/api/lockscreen/show');
}

export function exitLockScreen(): Promise<void> {
  return call('/api/lockscreen/exit');
}

/**
 * Health check. Any HTTP answer from DSLRBooth means the API is up (even a
 * non-success body). Note: this calls lockscreen/show, so it locks the booth.
 */
export async function testConnection(): Promise<boolean> {
  try {
    await call('/api/lockscreen/show');
    return true;
  } catch (error) {
    return !(error instanceof DslrBoothError && /unreachable|timed out/.test(error.message));
  }
}
