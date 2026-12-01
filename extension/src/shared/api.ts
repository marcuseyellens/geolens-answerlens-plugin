import { DEFAULT_SETTINGS } from './constants.js';
import type { Settings } from './types.js';

export function getSettings(): Settings {
  try {
    const raw = localStorage.getItem('geolens-settings');
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } as Settings;
  } catch { /* ignore */ }
  return DEFAULT_SETTINGS as Settings;
}

export function saveSettings(s: Settings): void {
  localStorage.setItem('geolens-settings', JSON.stringify(s));
}

export function flagHeaders(s: Settings = getSettings()): Record<string, string> {
  const enabled = Object.entries(s.flags).filter(([, on]) => on).map(([name]) => name);
  return {
    'X-Workspace': String(s.workspaceId),
    'X-Flags': enabled.join(','),
  };
}

export async function apiGet<T = any>(path: string, s: Settings = getSettings()): Promise<T> {
  const res = await fetch(`${s.apiBase}${path}`, { headers: flagHeaders(s) });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function apiPost<T = any>(path: string, body: unknown, s: Settings = getSettings()): Promise<T> {
  const res = await fetch(`${s.apiBase}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...flagHeaders(s) },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.error ?? `HTTP ${res.status}`) as Error & { code?: string; status?: number };
    err.code = data.code; err.status = res.status;
    throw err;
  }
  return res.json() as Promise<T>;
}

export async function apiPut<T = any>(path: string, body: unknown, s: Settings = getSettings()): Promise<T> {
  const res = await fetch(`${s.apiBase}${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...flagHeaders(s) },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

// 离线/浏览器未登录时的示例数据（与 spec 口径一致：三灯独立、无汇总分）
export const DEMO_REPORT = {
  level: 'ly0' as const,
  sentence: '这次看了 3 次有效回答，AI 提到你 2 次',
  lights: { light_mention: 'green' as const, light_recommendation: 'yellow' as const, light_link: 'unknown' as const },
  unknown_text: '还没测到，不是做得差',
  source_ref: 'ans_demo_1',
};

export const DEMO_IMPROVEMENTS = [
  { rank: 1, text: '把产品页的规格参数补全', fallback: false, source_ref: 'ob_demo_1' },
  { rank: 2, text: '让更多真实回答里有你的名字', fallback: false, source_ref: 'ob_demo_2' },
  { rank: 3, text: '占住还没人占的问题位置', fallback: false, source_ref: 'ob_demo_3' },
];

export const DEMO_BEFORE_AFTER = {
  points: [{ at: '2026-11-01', label: '第一次', value: 2 }, { at: '2026-11-28', label: '第二次', value: 3 }],
  disclaimer: '两次观察，不代表因果——AI 答案本来就波动',
};
