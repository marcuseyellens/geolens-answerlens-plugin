import { createServer } from 'node:http';
import { handle, registeredRoutes } from './http.js';
import { migrateUp, migrationStatus } from './db/migrations.js';
import { seedAll, seedTrafficRules, seedGlossary } from './db/seeds.js';
import { load, persist, insert, findOne } from './db/store.js';
import './routes/attribution.js';
import './routes/changes.js';
import './routes/agents.js';
import './routes/minimal.js';

export function bootstrap() {
  migrateUp();
  load();
  seedAll();
  seedTrafficRules(1);
  // 演示种子：品牌 1 的观测数据（供极简视图与交通灯演示）
  if (!findOne('answer_observation', (r) => r.brand_id === 1)) {
    const obs = [
      { dimension: 'mention', hit: true, citation_kind: 'verified', answer_ref: 'ans_demo_1' },
      { dimension: 'mention', hit: true, citation_kind: 'verified', answer_ref: 'ans_demo_2' },
      { dimension: 'mention', hit: false, citation_kind: 'verified', answer_ref: 'ans_demo_3' },
      { dimension: 'mention', hit: true, citation_kind: 'ghost', answer_ref: null },
      { dimension: 'recommendation', hit: true, citation_kind: 'verified', answer_ref: 'ans_demo_1' },
      { dimension: 'recommendation', hit: false, citation_kind: 'verified', answer_ref: 'ans_demo_4' },
      { dimension: 'link', hit: false, citation_kind: 'verified', answer_ref: null },
    ];
    for (const o of obs) insert('answer_observation', { brand_id: 1, ...o });
  }
  if (!findOne('improvement_lever', (r) => r.brand_id === 1)) {
    const levers = [
      { internal_name: 'mention', priority_rank: 1, source_ref: 'ob_demo_1' },
      { internal_name: 'n_valid', priority_rank: 2, source_ref: 'ob_demo_2' },
      { internal_name: 'white_gap', priority_rank: 3, source_ref: 'ob_demo_3' },
    ];
    for (const l of levers) insert('improvement_lever', { brand_id: 1, ...l });
  }
  if (!findOne('observation_point', (r) => r.brand_id === 1)) {
    insert('observation_point', { brand_id: 1, at: '2026-11-01', label: '第一次', value: 2 });
    insert('observation_point', { brand_id: 1, at: '2026-11-28', label: '第二次', value: 3 });
  }
  persist();
}

export function createApp() {
  bootstrap();
  return createServer((req, res) => { void handle(req, res); });
}

export function debugInfo() {
  return { routes: registeredRoutes(), migration: migrationStatus() };
}
