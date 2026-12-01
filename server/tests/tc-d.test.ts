import { test, describe, run } from './harness.js';
import { startServer, stopServer, api, on, assert, section } from './helper.js';
import { insert, findOne } from '../src/db/store.js';
import { classify } from '../src/domain/traffic-light.js';
import { isFlagOn } from '../src/flags.js';
import { NO_SOURCE_BLOCK, APPROVAL_REQUIRED_6, FORBIDDEN_SCOPE, DENOMINATOR_SPLIT } from '../src/constants.js';
import { debugInfo } from '../src/app.js';

describe('第六批 TC-D-01～TC-D-20', () => {
  let server: Awaited<ReturnType<typeof startServer>>;

  test.before(async () => { server = await startServer(); });
  test.after(async () => { await stopServer(server.server); });

  test('TC-D-01 引用来源含有效 answer_ref，可点开原始答案', async () => {
    section('TC-D-01');
    on('aeo_seven_products_20261123');
    await api(server.base, 'GET', '/api/v1/attribution/seed-answer?ref=ans_demo_1');
    insert('citation_source', {
      observation_id: 1, answer_ref: 'ans_demo_1', source_type: 'blog', domain: 'example.com',
      url: 'https://example.com', verbatim_excerpt: '原文逐字', citation_kind: 'verified', read_at: new Date().toISOString(),
    });
    const r = await api(server.base, 'GET', '/api/v1/attribution/citations?observationId=1');
    assert.equal(r.status, 200);
    assert.equal(r.body.citations[0].answer_ref, 'ans_demo_1');
    const answer = await api(server.base, 'GET', '/api/v1/attribution/answers/ans_demo_1');
    assert.equal(answer.status, 200);
    assert.ok(answer.body.text);
  });

  test('TC-D-02 引用来源缺 answer_ref，数字阻断不出报告', async () => {
    section('TC-D-02');
    on('aeo_seven_products_20261123');
    insert('citation_source', {
      observation_id: 2, answer_ref: null, source_type: 'blog', domain: 'x.com',
      citation_kind: 'verified', read_at: new Date().toISOString(),
    });
    const r = await api(server.base, 'GET', '/api/v1/attribution/citations?observationId=2');
    const blocked = r.body.citations.find((c: any) => c.id > 1);
    assert.equal(blocked.blocked, true);
    const answer = await api(server.base, 'GET', '/api/v1/attribution/answers/null');
    assert.equal(answer.status, 404);
    assert.equal(answer.body.error, NO_SOURCE_BLOCK);
  });

  test('TC-D-03 来源原文逐字一致', () => {
    section('TC-D-03');
    insert('citation_source', {
      observation_id: 3, answer_ref: 'ans_x', source_type: 'news', domain: 'n.com',
      verbatim_excerpt: '逐字原文 ABC', citation_kind: 'verified', read_at: new Date().toISOString(),
    });
    const row = findOne('citation_source', (r) => r.verbatim_excerpt === '逐字原文 ABC');
    assert.equal(row?.verbatim_excerpt, '逐字原文 ABC');
  });

  test('TC-D-04 ghost citation 单列，不并入可见度', async () => {
    section('TC-D-04');
    on('aeo_seven_products_20261123');
    insert('citation_source', { observation_id: 9, answer_ref: 'a1', domain: 'a.com', source_type: 'blog', citation_kind: 'verified', read_at: new Date().toISOString() });
    insert('citation_source', { observation_id: 9, answer_ref: null, domain: 'b.com', source_type: 'blog', citation_kind: 'ghost', read_at: new Date().toISOString() });
    const r = await api(server.base, 'GET', '/api/v1/attribution/citations?observationId=9');
    assert.equal(r.body.n_valid, 1);
    assert.equal(r.body.ghost_count, 1);
    assert.ok(r.body.ghost_citation_rate > 0);
    assert.ok(!('visibility_score' in r.body));
  });

  test('TC-D-05 n_valid 分母排除 ghost', async () => {
    section('TC-D-05');
    on('aeo_seven_products_20261123');
    const r = await api(server.base, 'GET', '/api/v1/brand/1/visibility/multidim');
    const m = r.body.dimensions.mention;
    assert.equal(m.ghost_count, 1);
    assert.ok(m.n_valid >= 2); // 只含 verified
    assert.ok(!('visibility_score' in r.body));
  });

  test('TC-D-06 白空格口径：claimant_brands 空 ⇒ is_white_gap=true', async () => {
    section('TC-D-06');
    insert('intent_gap', { brand_id: 1, intent_cluster: 'c1', claimant_brands: [], is_white_gap: true, status: 'open', detected_at: new Date().toISOString() });
    const r = await api(server.base, 'GET', '/api/v1/competitors/1/gaps');
    assert.equal(r.body.gaps[0].is_white_gap, true);
  });

  async function newProposal(brandId = 1) {
    on('aeo_seven_products_20261123');
    const r = await api(server.base, 'POST', '/api/v1/changes/proposals', {
      body: { brand_id: brandId, change_type: 'content', proposed_by: 'agent-1', payload: { text: 'x' } },
    });
    return r.body.id as number;
  }

  test('TC-D-07 变更未批准直接发布 → 409 approval_required', async () => {
    section('TC-D-07');
    const id = await newProposal();
    const r = await api(server.base, 'POST', `/api/v1/changes/proposals/${id}/publish`);
    assert.equal(r.status, 409);
    assert.equal(r.body.code, 'approval_required');
    assert.equal(r.body.error, APPROVAL_REQUIRED_6);
    const list = await api(server.base, 'GET', '/api/v1/changes/proposals');
    assert.equal(list.body.proposals.find((p: any) => p.id === id).status, 'proposed');
  });

  test('TC-D-08 非人批准变更 → 403', async () => {
    section('TC-D-08');
    const id = await newProposal();
    const r = await api(server.base, 'POST', `/api/v1/changes/proposals/${id}/approve`, {
      user: { isHuman: false, id: 'agent-x', role: 'agent' },
    });
    assert.equal(r.status, 403);
    const list = await api(server.base, 'GET', '/api/v1/changes/proposals');
    assert.equal(list.body.proposals.find((p: any) => p.id === id).approved_by, null);
  });

  test('TC-D-09 Agent 未逐条批准上线 → 409 instructions_not_approved', async () => {
    section('TC-D-09');
    on('aeo_seven_products_20261123');
    const a = await api(server.base, 'POST', '/api/v1/agents', { body: { brand_id: 1, name: 'A', role_type: 'QA', description: 'd', source_binding: { pages: ['/p'] } } });
    const id = a.body.id;
    await api(server.base, 'POST', `/api/v1/agents/${id}/build`, { body: { instructions: [{ seq: 1, text: 'i1' }], source_binding: { pages: ['/p'] } } });
    const r = await api(server.base, 'POST', `/api/v1/agents/${id}/launch`);
    assert.equal(r.status, 409);
    assert.equal(r.body.code, 'instructions_not_approved');
  });

  test('TC-D-10 never made up：指令引用不存在 source_binding → 构建失败', async () => {
    section('TC-D-10');
    on('aeo_seven_products_20261123');
    const a = await api(server.base, 'POST', '/api/v1/agents', { body: { brand_id: 1, name: 'B', source_binding: { pages: ['/known'] } } });
    const r = await api(server.base, 'POST', `/api/v1/agents/${a.body.id}/build`, {
      body: { instructions: [{ seq: 1, text: 'x', sourceRef: '/unknown' }], source_binding: { pages: ['/known'] } },
    });
    assert.equal(r.status, 422);
    assert.equal(r.body.code, 'never_made_up');
  });

  test('TC-D-11 Agent 请求 send/delete → 直接 forbidden，不写 grant', async () => {
    section('TC-D-11');
    on('aeo_seven_products_20261123');
    const a = await api(server.base, 'POST', '/api/v1/agents', { body: { brand_id: 1, name: 'C' } });
    const r = await api(server.base, 'POST', `/api/v1/agents/${a.body.id}/permission-request`, { body: { scope: 'send', resource_ref: 'mail:1' } });
    assert.equal(r.body.decision, 'forbidden');
    assert.equal(r.body.message, FORBIDDEN_SCOPE);
    const grants = await api(server.base, 'GET', `/api/v1/agents/${a.body.id}/grants`);
    assert.equal(grants.body.grants.length, 0);
  });

  test('TC-D-12 隐藏账户隔离：搜索/摘要/计数/上下文均无该账户', async () => {
    section('TC-D-12');
    on('aeo_seven_products_20261123');
    const a = await api(server.base, 'POST', '/api/v1/agents', { body: { brand_id: 1, name: 'D' } });
    await api(server.base, 'PUT', `/api/v1/agents/${a.body.id}/accounts/acct_x/isolation`, { body: { hidden: true } });
    const r = await api(server.base, 'GET', `/api/v1/agents/${a.body.id}/accounts/visible?candidates=acct_x,acct_y`);
    assert.deepEqual(r.body.accounts, ['acct_y']);
  });

  test('TC-D-13 承诺账本只读，无 UPDATE/DELETE 端点', async () => {
    section('TC-D-13');
    on('aeo_seven_products_20261123');
    const a = await api(server.base, 'POST', '/api/v1/agents', { body: { brand_id: 1, name: 'E' } });
    await api(server.base, 'POST', `/api/v1/agents/${a.body.id}/commitments/extract`, { body: { text: '下周一发规格', source_ref: 'mail:1' } });
    const r = await api(server.base, 'GET', `/api/v1/agents/${a.body.id}/commitments`);
    assert.equal(r.body.commitments.length, 1);
    const del = await api(server.base, 'DELETE', `/api/v1/agents/${a.body.id}/commitments/1`);
    assert.equal(del.status, 404); // 无写端点
  });

  test('TC-D-14 双分母分列，无 overall_success', async () => {
    section('TC-D-14');
    on('aeo_seven_products_20261123');
    const r = await api(server.base, 'GET', '/api/v1/agents/runs/exec_demo/metrics');
    assert.ok('call_success_rate' in r.body);
    assert.ok('task_completion_rate' in r.body);
    assert.ok(!('overall_success' in r.body));
    assert.equal(r.body.note, DENOMINATOR_SPLIT);
  });

  test('TC-D-15 人工确认纳入 trace（human_confirmation span）', async () => {
    section('TC-D-15');
    on('aeo_seven_products_20261123');
    const span = await api(server.base, 'POST', '/api/v1/agents/runs/span', {
      body: { execution_id: 'exec_h', agent_id: 1, prompt_version: 'p1', model_version: 'm1', span_type: 'human_confirmation', status: 'pending', evidence_ref: 'ev1', decided_by: 'human', decision: 'approve', changed_after: 'edited' },
    });
    assert.equal(span.status, 201);
    const r = await api(server.base, 'GET', '/api/v1/agents/runs/exec_h/trace');
    assert.ok(r.body.spans.some((s: any) => s.span_type === 'human_confirmation' && s.decided_by === 'human'));
  });

  test('TC-D-16 execution ID 串联：多段 trace 合并', async () => {
    section('TC-D-16');
    on('aeo_seven_products_20261123');
    await api(server.base, 'POST', '/api/v1/agents/runs/span', { body: { execution_id: 'exec_multi', agent_id: 1, prompt_version: 'p1', model_version: 'm1', span_type: 'model', status: 'success', evidence_ref: 'e1' } });
    await api(server.base, 'POST', '/api/v1/agents/runs/span', { body: { execution_id: 'exec_multi', agent_id: 1, prompt_version: 'p1', model_version: 'm1', span_type: 'tool', status: 'success', evidence_ref: 'e2' } });
    const r = await api(server.base, 'GET', '/api/v1/agents/runs/exec_multi/trace');
    assert.equal(r.body.spans.length, 2);
  });

  test('TC-D-17 trace 元数据完整：缺 prompt_version/model_version 告警', async () => {
    section('TC-D-17');
    on('aeo_seven_products_20261123');
    const r = await api(server.base, 'POST', '/api/v1/agents/runs/span', {
      body: { execution_id: 'exec_bad', agent_id: 1, prompt_version: '', model_version: 'm1', span_type: 'model', status: 'success' },
    });
    assert.equal(r.status, 400);
    assert.equal(r.body.code, 'missing_attribution');
  });

  test('TC-D-18 evidence_ref 空 → 409；非空 → 生成回归用例', async () => {
    section('TC-D-18');
    on('aeo_seven_products_20261123');
    const bad = await api(server.base, 'POST', '/api/v1/agents/runs/span', { body: { execution_id: 'exec_noev', agent_id: 1, prompt_version: 'p', model_version: 'm', span_type: 'model', status: 'failure' } });
    assert.equal(bad.status, 201); // 允许记录失败 span
    const exp = await api(server.base, 'POST', '/api/v1/agents/runs/exec_noev/export-regression');
    assert.equal(exp.status, 409);
    assert.equal(exp.body.code, 'no_evidence');
    await api(server.base, 'POST', '/api/v1/agents/runs/span', { body: { execution_id: 'exec_ok', agent_id: 1, prompt_version: 'p', model_version: 'm', span_type: 'model', status: 'success', evidence_ref: 'ev' } });
    const ok = await api(server.base, 'POST', '/api/v1/agents/runs/exec_ok/export-regression');
    assert.equal(ok.status, 200);
    assert.ok(ok.body.case);
  });

  test('TC-D-19 静态检查：无综合分字段、无已删路由、无自动发布端点', () => {
    section('TC-D-19');
    const info = debugInfo();
    const deleted = ['/prompts', '/site-audit', '/fix-kit', '/rescan-compare', '/evidence-drawer', '/reports'];
    for (const r of info.routes) {
      // 已删 6 条是前台顶级路由；/api/v1/reports/{id}/audit-summary 是报告附件 API（EXD-11，允许）
      for (const d of deleted) assert.ok(!(r.path === d || r.path.startsWith(d + '/')), `route ${r.path} is deleted top-level ${d}`);
    }
    // 无自动发布路径：publish 端点要求先 approve（状态机已 enforce）
    const autoPublish = info.routes.find((r: any) => r.path.includes('auto-publish'));
    assert.equal(autoPublish, undefined);
  });

  test('TC-D-20 flag 开关：关闭回第五批行为，开启增强可见', async () => {
    section('TC-D-20');
    on('aeo_seven_products_20261123');
    assert.equal(isFlagOn('aeo_seven_products_20261123'), true);
    const onR = await api(server.base, 'GET', '/api/v1/brand/1/visibility/multidim');
    assert.ok(onR.body.dimensions);
    // 关闭
    const { resetFlags } = await import('../src/flags.js');
    resetFlags();
    const offR = await api(server.base, 'GET', '/api/v1/brand/1/visibility/multidim');
    assert.deepEqual(offR.body.dimensions, {});
    const nav = await api(server.base, 'GET', '/api/v1/nav'); // 导航仍完整
    assert.ok(nav.body.nav.length >= 10);
  });

  test('TC-D-05b 分类器三灯独立（无合成字段）', () => {
    section('TC-D-05b');
    const a = classify({ dim: 'mention', hits: 4, nValid: 5, evidenceAnswerRefs: ['a'] });
    const b = classify({ dim: 'recommendation', hits: 4, nValid: 5, evidenceAnswerRefs: [] });
    assert.equal(a.light, 'green');
    assert.equal(b.light, 'yellow'); // 无证据不得 green
    assert.ok(!('score' in a));
  });
});

await run();
