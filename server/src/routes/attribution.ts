import { get, json } from '../http.js';
import { find, findOne, insert } from '../db/store.js';
import { isFlagOn } from '../flags.js';
import { NO_SOURCE_BLOCK } from '../constants.js';
import { HttpError } from '../domain/proposal.js';

// EXD-01: 引用来源溯源 + ghost 单列（DC-1/DC-2）
get('/api/v1/attribution/citations', (ctx) => {
  if (!isFlagOn('aeo_seven_products_20261123')) return json({ citations: [], ghost_citation_rate: null });
  const observationId = Number(ctx.query.get('observationId'));
  const citations = find('citation_source', (r) => r.observation_id === observationId);
  const verified = citations.filter((c) => c.citation_kind === 'verified');
  const ghost = citations.filter((c) => c.citation_kind === 'ghost');
  // n_valid 只含 verified；ghost 单列，不并入
  const nValid = verified.length;
  const ghostRate = citations.length > 0 ? ghost.length / citations.length : 0;
  return json({
    citations: citations.map((c) => ({
      id: c.id, answer_ref: c.answer_ref, source_type: c.source_type, domain: c.domain,
      url: c.url ?? null, verbatim_excerpt: c.verbatim_excerpt ?? null, citation_kind: c.citation_kind,
      source_ref: c.answer_ref ? c.answer_ref : null,
      blocked: !c.answer_ref,
    })),
    n_valid: nValid,
    ghost_citation_rate: ghostRate,
    ghost_count: ghost.length,
  });
});

// 原始 AI 答案快照（只读）；无 answer_ref → 404 + 阻断
get('/api/v1/attribution/answers/:answerRef', (ctx) => {
  if (!isFlagOn('aeo_seven_products_20261123')) throw new HttpError(404, NO_SOURCE_BLOCK, 'flag_off');
  const answer = findOne('answer_snapshot', (r) => r.answer_ref === ctx.params.answerRef);
  if (!answer) throw new HttpError(404, NO_SOURCE_BLOCK, 'no_source');
  return json(answer);
});

// 测试/演示用：写入原始答案快照（非 spec 端点，仅供本地种子）
get('/api/v1/attribution/seed-answer', (ctx) => {
  const ref = ctx.query.get('ref') ?? 'ans_demo_1';
  if (!findOne('answer_snapshot', (r) => r.answer_ref === ref)) {
    insert('answer_snapshot', { answer_ref: ref, text: '示例原始 AI 回答：关于该品牌的描述……', model: 'gpt-4o' });
  }
  return json({ answer_ref: ref });
});

// EXD-03: 多维可见性对比（三态分列，ghost 单列，无综合分）
get('/api/v1/brand/:brandId/visibility/multidim', (ctx) => {
  if (!isFlagOn('aeo_seven_products_20261123')) return json({ dimensions: {}, ghost_citation_rate: null });
  const brandId = Number(ctx.params.brandId);
  const observations = find('answer_observation', (r) => r.brand_id === brandId);
  const dimensions: Record<string, unknown> = {};
  for (const dim of ['mention', 'recommendation', 'link']) {
    const dimObs = observations.filter((o) => o.dimension === dim);
    const nValid = dimObs.filter((o) => o.citation_kind === 'verified').length;
    const hits = dimObs.filter((o) => o.hit === true && o.citation_kind === 'verified').length;
    const ghost = dimObs.filter((o) => o.citation_kind === 'ghost').length;
    dimensions[dim] = {
      n_valid: nValid,
      hits,
      hit_rate: nValid > 0 ? hits / nValid : null,
      ghost_count: ghost,
    };
  }
  return json({
    brand_id: brandId,
    dimensions,
    ghost_citation_rate: observations.length > 0
      ? observations.filter((o) => o.citation_kind === 'ghost').length / observations.length : 0,
    // 禁止：visibility_score / overall_success / composite
  });
});
