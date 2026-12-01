import type { IncomingMessage, ServerResponse } from 'node:http';

export interface Ctx {
  req: IncomingMessage;
  res: ServerResponse;
  params: Record<string, string>;
  query: URLSearchParams;
  body: Record<string, unknown>;
  user: { isHuman: boolean; id: string; role: string };
  workspaceId: number;
}

export type Handler = (ctx: Ctx) => unknown | Promise<unknown>;

interface Route { method: string; pattern: RegExp; keys: string[]; handler: Handler }

const routes: Route[] = [];

export function route(method: string, path: string, handler: Handler): void {
  const keys: string[] = [];
  const pattern = new RegExp('^' + path.replace(/:[A-Za-z_]+/g, (m) => {
    keys.push(m.slice(1));
    return '([^/]+)';
  }).replace(/\//g, '\\/') + '$');
  routes.push({ method, pattern, keys, handler });
}

export function get(path: string, h: Handler) { route('GET', path, h); }
export function post(path: string, h: Handler) { route('POST', path, h); }
export function put(path: string, h: Handler) { route('PUT', path, h); }
export function del(path: string, h: Handler) { route('DELETE', path, h); }

function send(res: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  });
  res.end(body);
}

export function json(data: unknown, status = 200) {
  return { __status: status, __data: data };
}

export async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method === 'OPTIONS') { send(res, 204, {}); return; }
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  let raw = '';
  for await (const chunk of req) raw += chunk;
  let body: Record<string, unknown> = {};
  if (raw) { try { body = JSON.parse(raw) as Record<string, unknown>; } catch { /* ignore */ } }

  const userHeader = req.headers['x-user'] as string | undefined;
  const user = userHeader ? JSON.parse(userHeader) as Ctx['user'] : { isHuman: true, id: 'demo-human', role: 'admin' };
  const workspaceId = Number(req.headers['x-workspace'] ?? 1);

  for (const r of routes) {
    if (r.method !== req.method) continue;
    const m = r.pattern.exec(url.pathname);
    if (!m) continue;
    const params: Record<string, string> = {};
    r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
    const ctx: Ctx = { req, res, params, query: url.searchParams, body, user, workspaceId };
    try {
      const result = await r.handler(ctx);
      if (result && typeof result === 'object' && '__status' in result) {
        const wrapped = result as { __status: number; __data: unknown };
        send(res, wrapped.__status, wrapped.__data);
      } else {
        send(res, 200, result ?? { ok: true });
      }
    } catch (err) {
      const e = err as { status?: number; message?: string; code?: string };
      send(res, e.status ?? 500, { error: e.message ?? 'internal_error', code: e.code });
    }
    return;
  }
  send(res, 404, { error: 'not_found', path: url.pathname });
}

export function registeredRoutes(): Array<{ method: string; path: string }> {
  return routes.map((r) => ({ method: r.method, path: r.pattern.source.replace(/\\\//g, '/').replace('^', '').replace('$', '') }));
}
