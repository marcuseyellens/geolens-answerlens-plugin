import { defineTable, tableNames, resetStore, persist } from './store.js';

// 16 张表：12 张第六批（EXD）+ 4 张第七批（EXM）
// 对应 spec §3.1；SQLite/JSON 运行时以 defineTable 落地，字段语义由应用层断言 + 测试保证。
export const EXD_TABLES = [
  'citation_source', 'intent_gap', 'answer_share_snapshot',
  'content_change_proposal', 'customer_agent', 'agent_instruction',
  'agent_permission_grant', 'agent_account_isolation', 'commitment_ledger',
  'agent_trace', 'agent_span', 'ai_ad_spot',
] as const;

export const EXM_TABLES = [
  'user_disclosure_pref', 'plain_glossary', 'traffic_rule_config', 'plain_disclaimer',
] as const;

export const ALL_TABLES = [...EXD_TABLES, ...EXM_TABLES] as const;

export const UP_ORDER = [
  'citation_source', 'intent_gap', 'answer_share_snapshot', 'content_change_proposal',
  'customer_agent', 'agent_instruction', 'agent_permission_grant', 'agent_account_isolation',
  'commitment_ledger', 'agent_trace', 'agent_span', 'ai_ad_spot',
  'user_disclosure_pref', 'plain_glossary', 'traffic_rule_config', 'plain_disclaimer',
] as const;

export function migrateUp(): void {
  for (const t of UP_ORDER) defineTable(t);
  persist();
}

export function migrateDown(): void {
  resetStore();
  persist();
}

export function migrationStatus(): { up: number; tables: string[]; missing: string[] } {
  const present = tableNames();
  const specTables = ALL_TABLES.filter((t) => present.includes(t));
  return {
    up: specTables.length,
    tables: specTables,
    missing: ALL_TABLES.filter((t) => !present.includes(t)),
  };
}
