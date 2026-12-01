import { SCHEMA_VERSION, FLAG_EXT } from '../domain/constants.js';
import type { Envelope } from '../domain/types.js';

// UI → Background 唯一通道；所有请求自动带 schemaVersion 与 flagScope
export async function send<T = unknown>(type: string, payload?: unknown): Promise<T> {
  const env: Envelope = { type, schemaVersion: SCHEMA_VERSION, flagScope: FLAG_EXT, payload, requestId: `r-${Date.now()}` };
  const res = await chrome.runtime.sendMessage(env);
  return res as T;
}

// Web preview 环境无 chrome.runtime：返回离线演示数据，保证页面可看
export async function sendPreview<T>(type: string, payload?: unknown, demo?: T): Promise<T> {
  if (typeof chrome !== 'undefined' && chrome.runtime?.id) return send<T>(type, payload);
  return demo as T;
}
