#!/usr/bin/env node
// AnswerLens Extension v2 独立 CI 红线检查器（EXB-20 / §7），不复用 Web 平台检查器
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const failures = [];
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (['node_modules', 'dist', 'tests', 'chunks'].includes(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|js)$/.test(name)) out.push(p);
  }
  return out;
}
const SRC = join(ROOT, 'extension/src');
const files = walk(SRC);
function strip(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}
const all = files.map((f) => ({ file: relative(ROOT, f), text: strip(readFileSync(f, 'utf-8')) }));
const manifest = JSON.parse(readFileSync(join(ROOT, 'extension/public/manifest.json'), 'utf-8'));
const pkg = JSON.parse(readFileSync(join(ROOT, 'extension/package.json'), 'utf-8'));
const constants = readFileSync(join(ROOT, 'extension/src/domain/constants.ts'), 'utf-8');

// 1. 禁汇总分字段（常量表本身合法，白名单 constants.ts）
for (const { file, text } of all) {
  if (file.endsWith('constants.ts')) continue;
  for (const f of ['visibility_score', 'aeo_score', 'overall_score', 'visibility_index', 'visibility_total']) {
    if (new RegExp(`\\b${f}\\b`).test(text)) failures.push(`[禁汇总分] ${file} 出现 ${f}`);
  }
}
// 2. 禁三态合并：MentionObservation 三字段独立
const types = readFileSync(join(ROOT, 'extension/src/domain/types.ts'), 'utf-8');
for (const f of ['mentionFlag', 'recommendationFlag', 'linkFlag']) if (!types.includes(f)) failures.push(`[禁三态合并] 缺字段 ${f}`);
// 3. 禁 unknown 渲染 red：渲染文案固定
const popup = readFileSync(join(ROOT, 'extension/src/ui/PopupApp.tsx'), 'utf-8');
if (!popup.includes('还没测到')) failures.push('[unknown≠red] popup 缺灰卡文案');
// 4. 禁自动发布/投放：无 publish 自动端点
for (const { file, text } of all) {
  if (/autoPublish|draft\s*->\s*live|published_direct/.test(text)) failures.push(`[禁自动发布] ${file}`);
}
// 5. 禁 send/delete 放行
const sm = readFileSync(join(ROOT, 'extension/src/domain/state-machine.ts'), 'utf-8');
if (!sm.includes('isForbidden')) failures.push('[禁 send/delete] state-machine 缺 isForbidden');
// 6. 禁财务过账
for (const { file, text } of all) {
  if (/postJournal|autoPost|过账端点/.test(text)) failures.push(`[禁财务过账] ${file}`);
}
// 7. 禁权限越界
const perms = manifest.permissions || [];
for (const bad of ['<all_urls>', 'cookies', 'webRequest']) {
  if (perms.includes(bad)) failures.push(`[权限越界] permissions 含 ${bad}`);
}
if ((manifest.host_permissions || []).length) failures.push('[权限越界] host_permissions 非空');
// 8. 禁密钥明文：SET_BYOK_KEY 只收密文
const bg = readFileSync(join(ROOT, 'extension/src/background.ts'), 'utf-8');
if (!bg.includes('hasPlainKeyInObject')) failures.push('[禁密钥明文] background 缺明文检测');
// 9. 禁黑话泄漏默认层：LY-0 文案不含内部词
const internal = ['mention', 'n_valid', 'paused_live', 'ghost citation'];
for (const t of internal) {
  const re = new RegExp(`['"\`][^'"\`]*${t}[^'"\`]*['"\`]`);
  if (re.test(popup)) failures.push(`[默认层黑话] popup 文案含 ${t}`);
}
// 10. 禁效果承诺：自述数据不进文案
for (const { file, text } of all) {
  for (const claim of ['42%', '132%', '12X', '52.8%', '保证排名', '一定变好', '效果承诺']) {
    if (text.includes(claim)) failures.push(`[效果承诺] ${file} 出现 ${claim}`);
  }
}
// 11. flag 隔离：扩展 flag 与 Web 八 flag 不同
if (constants.includes('aeo_minimal_ui') || constants.includes('aeo_seven_products')) failures.push('[flag 隔离] 混入 Web 平台 flag');
// 12. 口径版本 1.3
if (!constants.includes("METHODOLOGY_VERSION = '1.3'")) failures.push('[口径版本] 不是 1.3');
// 版本：v2.0
if (manifest.version !== '2.0.0' || pkg.version !== '2.0.0') failures.push('[版本] 非 2.0.0');
// 五组件入口
for (const f of ['popup.html', 'options.html', 'sidepanel.html']) {
  try { readFileSync(join(ROOT, 'extension', f)); } catch { failures.push(`[组件缺失] ${f}`); }
}

console.log('=== CI 静态检查（EXB-20 / §7 插件版独立） ===');
console.log(`扫描文件: ${files.length}`);
if (failures.length) {
  for (const f of failures) console.error('FAIL', f);
  console.error(`\n${failures.length} 项失败`);
  process.exit(1);
}
console.log('全部通过：禁汇总分 / 禁三态合并 / unknown≠red / 禁自动发布 / 禁 send-delete / 禁财务过账 / 权限最小化 / 禁密钥明文 / 默认层零黑话 / 禁效果承诺 / flag 隔离 / 口径 1.3 / v2.0');
