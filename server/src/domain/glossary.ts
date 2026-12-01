import { all, findOne } from '../db/store.js';
import type { FlagName } from '../flags.js';
import { isFlagOn } from '../flags.js';

type Level = 'ly0' | 'ly1' | 'ly2';

export interface TranslationResult { text: string; missingKeys: string[] }

// 服务端术语映射（DC-M-2 / INV-M-2）：ly0/ly1 走 plain_glossary，缺映射回退 ly2 + 告警
export function translate(text: string, level: Level): TranslationResult {
  if (level === 'ly2') return { text, missingKeys: [] };
  const rows = all<{ gloss_key: string; internal_term: string; customer_phrase: string }>('plain_glossary');
  let out = text;
  const missingKeys: string[] = [];
  for (const row of rows) {
    if (out.includes(row.internal_term)) {
      out = out.split(row.internal_term).join(row.customer_phrase);
    }
  }
  // 检查是否仍有内部词泄漏（未映射）
  for (const row of rows) {
    if (out.includes(row.internal_term)) missingKeys.push(row.gloss_key);
  }
  return { text: out, missingKeys };
}

export function customerText(internalTerm: string, level: Level): { text: string; fallback: boolean } {
  if (level === 'ly2') return { text: internalTerm, fallback: false };
  const row = findOne<{ customer_phrase: string }>('plain_glossary', (r) => r.internal_term === internalTerm);
  if (!row) return { text: internalTerm, fallback: true }; // 缺映射 → 回退 ly2 + 告警
  return { text: row.customer_phrase, fallback: false };
}

export function effectiveLevel(requested: Level, flag: FlagName = 'aeo_minimal_ui_20261126'): Level {
  // flag 关 → 强制 ly2（INV-M-3）
  if (!isFlagOn(flag)) return 'ly2';
  // ly1 为临时态，不落库；只允许 ly0/ly2 持久化
  if (requested === 'ly1') return 'ly0';
  return requested;
}
