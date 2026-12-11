import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';

const envSchema = z.object({
  GATE_API_BASE_URL: z.string().url(),
  DSLRBOOTH_API_URL: z.string().url().default('http://localhost:1500'),
  DSLRBOOTH_API_PASSWORD: z.string().min(1, 'DSLRBOOTH_API_PASSWORD is required'),
  BOOTH_ID: z.string().min(1).default('default'),
  POLL_INTERVAL_MS: z.coerce.number().int().min(500).default(2000),
  SESSION_TIMEOUT_MS: z.coerce.number().int().min(30_000).default(300_000),
});

export type BoothEnv = z.infer<typeof envSchema>;

function parseDotEnv(contents: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

/** Candidate .env locations, first match wins. Real process env vars always take precedence. */
function envFileCandidates(): string[] {
  const candidates = [
    path.join(app.getPath('userData'), '.env'),
    path.join(path.dirname(app.getPath('exe')), '.env'),
    path.join(app.getAppPath(), '.env'),
    path.join(process.cwd(), '.env'),
  ];
  return [...new Set(candidates)];
}

function loadDotEnvFile(): string | null {
  for (const file of envFileCandidates()) {
    if (!fs.existsSync(file)) continue;
    const parsed = parseDotEnv(fs.readFileSync(file, 'utf8'));
    for (const [key, value] of Object.entries(parsed)) {
      if (process.env[key] === undefined) process.env[key] = value;
    }
    return file;
  }
  return null;
}

let cached: BoothEnv | null = null;

/** Loads and validates env once. Throws a readable error listing every problem. Never logs values. */
export function getEnv(): BoothEnv {
  if (cached) return cached;
  loadDotEnvFile();
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n');
    throw new Error(
      `Invalid Lunaro Gate configuration.\n${problems}\n\nSearched for .env in:\n${envFileCandidates().join('\n')}`,
    );
  }
  cached = result.data;
  return cached;
}
