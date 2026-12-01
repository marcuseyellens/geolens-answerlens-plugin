import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { existsSync, unlinkSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApp, bootstrap } from '../src/app.js';
import { resetStore, persist, configureStore } from '../src/db/store.js';
import { setFlag, resetFlags } from '../src/flags.js';

let serverSeq = 0;

export interface ApiResult { status: number; body: any }

export async function startServer(): Promise<{ server: Server; base: string }> {
  const file = join(tmpdir(), `geolens-test-${process.pid}-${serverSeq++}.json`);
  if (existsSync(file)) unlinkSync(file);
  configureStore(file);
  resetStore();
  bootstrap();
  const server = createApp();
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address() as AddressInfo;
  return { server, base: `http://127.0.0.1:${port}` };
}

export async function stopServer(server: Server): Promise<void> {
  await new Promise<void>((r) => server.close(() => r()));
}

export async function api(
  base: string, method: string, path: string,
  opts: { body?: unknown; user?: Record<string, unknown>; headers?: Record<string, string> } = {},
): Promise<ApiResult> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(opts.headers ?? {}) };
  if (opts.user) headers['x-user'] = JSON.stringify(opts.user);
  const res = await fetch(`${base}${path}`, {
    method, headers, body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  let body: any = {};
  try { body = await res.json(); } catch { /* ignore */ }
  return { status: res.status, body };
}

export function on(...flags: Array<Parameters<typeof setFlag>[0]>): void {
  resetFlags();
  for (const f of flags) setFlag(f, true);
}

export function section(name: string): void {
  console.log(`  ▶ ${name}`);
}

export { assert };
