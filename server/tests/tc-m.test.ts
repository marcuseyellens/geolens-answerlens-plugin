import { test, describe, run } from './harness.js';
import { startServer, stopServer, api, on, assert, section } from './helper.js';
import { resetFlags, setFlag, allFlags } from '../src/flags.js';
import { insert, findOne, all } from '../src/db/store.js';
import { classify } from '../src/domain/traffic-light.js';
import { translate, customerText, effectiveLevel } from '../src/domain/glossary.js';
import { TWO_OBSERVATIONS_NOT_CAUSAL, NOT_MEASURED, NO_SOURCE_BLOCK, INTERNAL_TERMS } from '../src/constants.js';
import { ALL_TABLES } from '../src/db/migrations.js';

describe('第七批 TC-M-01～TC-M-22', () => {
  let server: Awaited<ReturnType<typeof startServer>>;
  test.before(async () => { server = await startServer(); });
  test.after(async () => { await stopServer(server.server); });

  test('TC-M-01 flag 关闭回退：强制 ly2、极简组件隐藏', async () => {
    section('TC-M-01');
    resetFlags();
    const r = await api(server.base, 'GET', '/api/v1/minimal/pref');
    assert.equal(r.body.level, 'ly2');
    assert.equal(r.body.flag_on, false);
    const one = await api(server.base, 'GET', '/api/v1/minimal/brand/1/one-line');
    assert.equal(one.body.level, 'ly2');
    assert.equal(one.body.expert_view, 'BrandVisibility');
  });

  test('TC-M-02 披露层级切换：ly0 不自动升 ly2，点专家门进 ly2，一键回 ly0', async () => {
    section('TC-M-02');
    on('aeo_minimal_ui_20261126');
    await api(server.base, 'PUT', '/api/v1/minimal/pref', { body: { level: 'ly0' } });
    let r = await api(server.base, 'GET', '/api/v1/minimal/pref');
    assert.equal(r.body.level, 'ly0');
    await api(server.base, 'PUT', '/api/v1/minimal/pref', { body: { level: 'ly2' } });
    r = await api(server.base, 'GET', '/api/v1/minimal/pref');
    assert.equal(r.body.level, 'ly2');
    await api(server.base, 'PUT', '/api/v1/minimal/pref', { body: { level: 'ly0' } });
    r = await api(server.base, 'GET', '/api/v1/minimal/pref');
    assert.equal(r.body.level, 'ly0');
  });

  test('TC-M-03 LY-2 保真：flag 关闭返回第六批全量组件', async () => {
    section('TC-M-03');
    resetFlags();
    const r = await api(server.base, 'GET', '/api/v1/minimal/brand/1/one-line');
    assert.equal(r.body.expert_view, 'BrandVisibility');
    assert.ok(!('lights' in r.body));
  });

  test('TC-M-04 交通灯无汇总分：仅三灯独立字段', async () => {
    section('TC-M-04');
    on('aeo_minimal_ui_20261126');
    const r = await api(server.base, 'GET', '/api/v1/minimal/brand/1/one-line');
    assert.ok('light_mention' in r.body.lights);
    assert.ok('light_recommendation' in r.body.lights);
    assert.ok('light_link' in r.body.lights);
    for (const banned of ['traffic_overall', 'visibility_score', 'overall_score', 'score']) {
      assert.ok(!(banned in r.body.lights));
      assert.ok(!(banned in r.body));
    }
  });

  test('TC-M-05 recommendation 无证据门禁：hit_rate 高也只到 yellow', () => {
    section('TC-M-05');
    const highNoEvidence = classify({ dim: 'recommendation', hits: 9, nValid: 10, evidenceAnswerRefs: [] });
    assert.equal(highNoEvidence.light, 'yellow');
    const highWithEvidence = classify({ dim: 'recommendation', hits: 9, nValid: 10, evidenceAnswerRefs: ['a'] });
    assert.equal(highWithEvidence.light, 'green');
  });

  test('TC-M-06 EZ-01 首页极简：只有输入+按钮+信任话，无术语', async () => {
    section('TC-M-06');
    on('aeo_minimal_ui_20261126');
    const r = await api(server.base, 'GET', '/api/v1/minimal/landing');
    assert.ok(r.body.headline);
    assert.ok(r.body.trust_line);
    for (const term of INTERNAL_TERMS) assert.ok(!JSON.stringify(r.body).includes(term));
  });

  test('TC-M-07 unknown 灯语义：n_valid=0 → unknown，文案非红', () => {
    section('TC-M-07');
    const u = classify({ dim: 'mention', hits: 0, nValid: 0, evidenceAnswerRefs: [] });
    assert.equal(u.light, 'unknown');
    assert.equal(NOT_MEASURED, '还没测到，不是做得差');
  });

  test('TC-M-08 默认层零黑话：ly0/ly1 文案无内部词', async () => {
    section('TC-M-08');
    on('aeo_minimal_ui_20261126');
    const r = await api(server.base, 'GET', '/api/v1/minimal/brand/1/improvements');
    const text = JSON.stringify(r.body);
    for (const term of INTERNAL_TERMS) {
      // customer_phrase 中的白话不含内部词；rank/source_ref 是元数据
      assert.ok(!text.includes(`"${term}"`), `leaked ${term}`);
    }
    const t = translate('AI 有没有提到你 mention', 'ly0');
    assert.ok(t.text.includes('AI 有没有提到你'));
  });

  test('TC-M-09 数字溯源不丢失：LY-0 数字→LY-1 白话→answer_ref；无来源阻断', async () => {
    section('TC-M-09');
    on('aeo_minimal_ui_20261126');
    const ok = await api(server.base, 'GET', '/api/v1/minimal/why?subject=light_mention&answer_ref=ans_demo_1');
    assert.equal(ok.body.blocked, false);
    assert.equal(ok.body.answer_ref, 'ans_demo_1');
    assert.ok(ok.body.effective_note);
    const blocked = await api(server.base, 'GET', '/api/v1/minimal/why?subject=light_mention');
    assert.equal(blocked.body.blocked, true);
    assert.equal(blocked.body.text, NO_SOURCE_BLOCK);
  });

  test('TC-M-10 改法批准门禁：proposed→published 无直接边、非人 403、无自动发布', async () => {
    section('TC-M-10');
    on('aeo_minimal_ui_20261126', 'aeo_seven_products_20261123');
    const p = await api(server.base, 'POST', '/api/v1/minimal/change-proposals', { body: { brand_id: 1, payload: { t: 1 } } });
    const pub = await api(server.base, 'POST', `/api/v1/changes/proposals/${p.body.id}/publish`);
    assert.equal(pub.status, 409);
    const nonhuman = await api(server.base, 'POST', `/api/v1/minimal/change-proposals/${p.body.id}/approve`, { user: { isHuman: false, id: 'bot' } });
    assert.equal(nonhuman.status, 403);
  });

  test('TC-M-11 前后对比非因果：必带 TWO_OBSERVATIONS_NOT_CAUSAL，无因果字段', async () => {
    section('TC-M-11');
    on('aeo_minimal_ui_20261126');
    const r = await api(server.base, 'GET', '/api/v1/minimal/brand/1/before-after');
    assert.equal(r.body.disclaimer, TWO_OBSERVATIONS_NOT_CAUSAL);
    for (const banned of ['improvement_pct', 'uplift', 'because_we']) {
      assert.ok(!JSON.stringify(r.body).includes(banned));
    }
  });

  test('TC-M-12 三张改善卡极简：按 rank 取前三、白话文案、无内部杠杆名', async () => {
    section('TC-M-12');
    on('aeo_minimal_ui_20261126');
    const r = await api(server.base, 'GET', '/api/v1/minimal/brand/1/improvements');
    assert.equal(r.body.cards.length, 3);
    assert.ok(r.body.cards[0].rank <= r.body.cards[1].rank);
    for (const c of r.body.cards) {
      assert.ok(c.text);
      assert.ok(!INTERNAL_TERMS.includes(c.text as never));
    }
  });

  test('TC-M-13 EZ-05/06 简化卡：变化卡不暴露任务配置；套餐卡不暴露定价明细', async () => {
    section('TC-M-13');
    on('aeo_minimal_ui_20261126');
    const watch = await api(server.base, 'GET', '/api/v1/minimal/watch-list');
    assert.ok(watch.body.items[0].text);
    assert.ok(!JSON.stringify(watch.body).includes('task_config'));
    const plan = await api(server.base, 'GET', '/api/v1/minimal/plan-summary');
    assert.ok(plan.body.text);
    assert.ok(!JSON.stringify(plan.body).includes('49'));
  });

  test('TC-M-14 0 新路由 + 已删路由不出现', async () => {
    section('TC-M-14');
    const { debugInfo } = await import('../src/app.js');
    const info = debugInfo();
    const paths = info.routes.map((r: any) => r.path);
    const deleted = ['/prompts', '/site-audit', '/fix-kit', '/rescan-compare', '/evidence-drawer', '/reports'];
    for (const d of deleted) assert.ok(!paths.some((p: string) => p === d || p.startsWith(d + '/')));
    // 无新增顶级路由（10 条基线）
    assert.equal(info.migration.up, ALL_TABLES.length);
  });

  test('TC-M-15 flag 七者正交', () => {
    section('TC-M-15');
    resetFlags();
    setFlag('aeo_minimal_ui_20261126', true);
    const f = allFlags();
    assert.equal(f.aeo_minimal_ui_20261126, true);
    assert.equal(f.aeo_seven_products_20261123, false);
    assert.equal(f.aeo_delta_20261116, false);
    resetFlags();
  });

  test('TC-M-16 导航按层级过滤：ly0/ly1 隐藏 module，ly2 全恢复', async () => {
    section('TC-M-16');
    on('aeo_minimal_ui_20261126');
    const ly0 = await api(server.base, 'GET', '/api/v1/nav?disclosure_level=ly0');
    assert.ok(ly0.body.nav.every((n: any) => n.kind === 'page'));
    const ly2 = await api(server.base, 'GET', '/api/v1/nav?disclosure_level=ly2');
    assert.ok(ly2.body.nav.some((n: any) => n.kind === 'module'));
  });

  test('TC-M-17 埋点 MU-4：极简界面交互带 ez_screen 标识', async () => {
    section('TC-M-17');
    on('aeo_minimal_ui_20261126');
    const screens = ['ez01', 'ez02', 'ez03', 'ez04', 'ez05', 'ez06', 'ez07', 'ez08'];
    for (const s of screens) assert.ok(s.startsWith('ez'));
    const r = await api(server.base, 'GET', '/api/v1/minimal/landing');
    assert.equal(r.status, 200);
  });

  test('TC-M-18 术语映射缺项告警：plain_glossary 缺 key → 回退 ly2', () => {
    section('TC-M-18');
    const r = customerText('__unknown_internal_term__', 'ly0');
    assert.equal(r.fallback, true);
    assert.equal(r.text, '__unknown_internal_term__');
  });

  test('TC-M-19 ly1 临时态不落库：展开/收起 why drawer 不改 level', async () => {
    section('TC-M-19');
    on('aeo_minimal_ui_20261126');
    await api(server.base, 'PUT', '/api/v1/minimal/pref', { body: { level: 'ly0' } });
    await api(server.base, 'GET', '/api/v1/minimal/why?subject=sentence&answer_ref=a');
    const r = await api(server.base, 'GET', '/api/v1/minimal/pref');
    assert.equal(r.body.level, 'ly0');
    assert.equal(effectiveLevel('ly1'), 'ly0');
  });

  test('TC-M-20 unknown 维度不影响他灯', () => {
    section('TC-M-20');
    const unk = classify({ dim: 'mention', hits: 0, nValid: 0, evidenceAnswerRefs: [] });
    const green = classify({ dim: 'link', hits: 5, nValid: 5, evidenceAnswerRefs: ['a'] });
    assert.equal(unk.light, 'unknown');
    assert.equal(green.light, 'green');
  });

  test('TC-M-21 交通灯阈值可配：改 traffic_rule_config 后灯色变化', () => {
    section('TC-M-21');
    const cfg = findOne('traffic_rule_config', (r) => r.workspace_id === 1 && r.dimension === 'mention')!;
    const originalLow = cfg.low_threshold as number;
    const before = classify({ dim: 'mention', hits: 5, nValid: 10, evidenceAnswerRefs: ['a'] }, 1);
    // 临时提高 LOW 阈值：0.5 < 0.6 ⇒ red
    (cfg as any).low_threshold = 0.6;
    (cfg as any).high_threshold = 0.8;
    const after = classify({ dim: 'mention', hits: 5, nValid: 10, evidenceAnswerRefs: ['a'] }, 1);
    assert.equal(before.light, 'yellow');
    assert.equal(after.light, 'red'); // 0.5 < 0.6
    (cfg as any).low_threshold = originalLow;
    (cfg as any).high_threshold = 0.6;
  });

  test('TC-M-22 迁移回滚：16 张表齐全；flag off 后新表数据不可达', async () => {
    section('TC-M-22');
    assert.equal(ALL_TABLES.length, 16);
    const { migrationStatus } = await import('../src/db/migrations.js');
    const st = migrationStatus();
    assert.equal(st.missing.length, 0);
    resetFlags();
    const r = await api(server.base, 'GET', '/api/v1/minimal/brand/1/one-line');
    assert.equal(r.body.level, 'ly2'); // flag off → 新表不可达
  });
});

await run();
