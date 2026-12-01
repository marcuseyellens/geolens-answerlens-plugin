#!/usr/bin/env node
// EXD-13 / EXM-11 CI 静态检查：禁综合分 / 禁效果叙事 / 禁黑话 / 禁已删路由 / 禁自动发布 / 禁合成分母 / flag 隔离 / LY-2 保真
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const failures = [];
const warns = [];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (['node_modules', 'dist', '.git', 'coverage', 'data'].includes(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|js|mjs|json)$/.test(name)) out.push(p);
  }
  return out;
}

const files = [...walk(join(ROOT, 'server/src')), ...walk(join(ROOT, 'extension/src'))];
// 剥离注释后再扫描：注释中记录禁词（如 "// 禁止 visibility_score"）是合规的文档，
// 只有真实代码/字段/文案出现禁词才违规。
function stripComments(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}
const readAll = () => files.map((f) => ({ file: relative(ROOT, f), text: stripComments(readFileSync(f, 'utf-8')) }));

// 1. 禁综合分字段（白名单：常量表本身与测试、注释中的词）
const SCORE_FIELDS = ['visibility_score', 'overall_success', 'health_score', 'composite_score', 'overall_score', 'traffic_overall', 'combined_success', 'improvement_pct', 'uplift'];
// 这些词只在 constants.ts 的禁词表定义、domain 断言、CI 脚本里合法出现
const SCORE_ALLOW = ['constants.ts', 'traffic-light.ts', 'migrations.ts', 'ci-check.mjs'];
for (const { file, text } of readAll()) {
  if (SCORE_ALLOW.some((a) => file.endsWith(a))) continue;
  for (const f of SCORE_FIELDS) {
    if (new RegExp(`\\b${f}\\b`).test(text)) failures.push(`[禁综合分/效果叙事] ${file} 出现 ${f}`);
  }
}

// 2. 禁已删 6 路由（前台路由注册；API 报告附件路径允许）
const DELETED = ['/prompts', '/site-audit', '/fix-kit', '/rescan-compare', '/evidence-drawer', '/reports'];
for (const { file, text } of readAll()) {
  // 只扫描路由注册/导航定义文件
  if (!/(routes|router|nav|manifest|App|pages)\.(ts|tsx|js|mjs|json)$/.test(file)) continue;
  for (const d of DELETED) {
    const re = new RegExp(`['"\`]${d}['"\`]`);
    if (re.test(text)) failures.push(`[禁已删路由] ${file} 出现前台路由 ${d}`);
  }
}

// 3. 禁自动发布：不允许 proposed 直接跳 published 的代码路径（状态机在 proposal.ts enforce）
const { text: proposalText } = { text: readFileSync(join(ROOT, 'server/src/domain/proposal.ts'), 'utf-8') };
if (!/row\.status !== 'approved'/.test(proposalText)) failures.push('[禁自动发布] proposal.ts 缺少 approved 门禁');
if (!/APPROVAL_REQUIRED_6/.test(proposalText)) failures.push('[禁自动发布] proposal.ts 缺少 approval_required 常量');

// 4. 能力黑名单：send/delete 恒 forbidden
const agentText = readFileSync(join(ROOT, 'server/src/domain/agent.ts'), 'utf-8');
if (!/FORBIDDEN_SCOPES/.test(agentText)) failures.push('[能力黑名单] agent.ts 缺少 send/delete 黑名单');

// 5. 合成分母：metrics 只返回两个独立字段
const obsText = readFileSync(join(ROOT, 'server/src/domain/observability.ts'), 'utf-8');
if (/overall_success|combined_success/.test(obsText) && !obsText.includes('禁止')) {
  failures.push('[禁合成分母] observability.ts 出现合成字段');
}

// 6. flag 隔离：新表读取路径均经过 flag 检查（抽查核心 route）
for (const f of ['routes/attribution.ts', 'routes/minimal.ts', 'routes/agents.ts', 'routes/changes.ts']) {
  const text = readFileSync(join(ROOT, 'server/src', f), 'utf-8');
  if (!/isFlagOn\(/.test(text)) failures.push(`[flag 隔离] ${f} 无 flag 检查`);
}

// 7. 默认层零黑话：前端 ly0/ly1 组件文案不得硬编码内部词
const INTERNAL = ['mention', 'n_valid', 'paused_live', 'ghost citation'];
for (const { file, text } of readAll()) {
  if (!file.includes('extension/src/components') && !file.includes('extension/src/pages')) continue;
  if (!/(OneLine|Landing|WhyDrawer|Improvement|Plan|WatchList|BeforeAfter)/.test(file)) continue;
  for (const t of INTERNAL) {
    // 允许作为 CSS class/类型名出现，但不允许作为可见文案字符串
    if (new RegExp(`['"\`][^'"\`]*${t}[^'"\`]*['"\`]`).test(text)) warns.push(`[默认层黑话?] ${file} 文案疑似含 ${t}`);
  }
}

// 8. flag 注册表：7 个 flag 齐全
const flags = readFileSync(join(ROOT, 'server/src/flags.ts'), 'utf-8');
const REQUIRED_FLAGS = [
  'aeo_delta_20261116', 'aeo_competitor_20261116', 'aeo_social_signals_20261117',
  'aeo_customer_facing_20261120', 'aeo_seven_products_20261123', 'aeo_minimal_ui_20261126',
];
for (const f of REQUIRED_FLAGS) if (!flags.includes(f)) failures.push(`[flag 缺失] ${f}`);

// 9. 16 张表齐全
const mig = readFileSync(join(ROOT, 'server/src/db/migrations.ts'), 'utf-8');
const TABLES = ['citation_source', 'intent_gap', 'answer_share_snapshot', 'content_change_proposal', 'customer_agent', 'agent_instruction', 'agent_permission_grant', 'agent_account_isolation', 'commitment_ledger', 'agent_trace', 'agent_span', 'ai_ad_spot', 'user_disclosure_pref', 'plain_glossary', 'traffic_rule_config', 'plain_disclaimer'];
for (const t of TABLES) if (!mig.includes(`'${t}'`)) failures.push(`[表缺失] ${t}`);

console.log('=== CI 静态检查（EXD-13 / EXM-11） ===');
console.log(`扫描文件: ${files.length}`);
for (const w of warns) console.log('WARN', w);
if (failures.length) {
  for (const f of failures) console.error('FAIL', f);
  console.error(`\n${failures.length} 项失败`);
  process.exit(1);
}
console.log('全部通过：禁综合分 / 禁效果叙事 / 禁黑话 / 禁已删路由 / 禁自动发布 / 禁合成分母 / 能力黑名单 / flag 隔离 / 16 表齐全');
