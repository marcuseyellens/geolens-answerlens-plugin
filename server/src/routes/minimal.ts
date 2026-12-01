import { get, put, post, json } from '../http.js';
import { isFlagOn } from '../flags.js';
import { HttpError } from '../domain/proposal.js';
import { findOne, find, insert, update } from '../db/store.js';
import { classifyThree, validateNoAggregate } from '../domain/traffic-light.js';
import { effectiveLevel, customerText, translate } from '../domain/glossary.js';
import {
  TWO_OBSERVATIONS_NOT_CAUSAL, NO_SOURCE_BLOCK, EXPERT_GATE_LABEL, NOT_MEASURED,
} from '../constants.js';
import { createProposal, approveProposal } from '../domain/proposal.js';

type Level = 'ly0' | 'ly1' | 'ly2';

function currentLevel(ctx: { workspaceId: number; user: { id: string } }): Level {
  const pref = findOne<{ level: Level }>('user_disclosure_pref', (r) => r.workspace_id === ctx.workspaceId && r.user_id === ctx.user.id);
  return effectiveLevel(pref?.level ?? 'ly0');
}

// EXM-01: 披露层级偏好（ly1 不落库）
get('/api/v1/minimal/pref', (ctx) => {
  const pref = findOne<{ level: Level }>('user_disclosure_pref', (r) => r.workspace_id === ctx.workspaceId && r.user_id === ctx.user.id);
  return json({ level: effectiveLevel(pref?.level ?? 'ly0'), flag_on: isFlagOn('aeo_minimal_ui_20261126') });
});

put('/api/v1/minimal/pref', (ctx) => {
  if (!isFlagOn('aeo_minimal_ui_20261126')) return json({ level: 'ly2' });
  const level = String(ctx.body.level ?? '');
  if (level !== 'ly0' && level !== 'ly2') throw new HttpError(400, 'level must be ly0 or ly2 (ly1 is transient)', 'invalid_level');
  const existing = findOne('user_disclosure_pref', (r) => r.workspace_id === ctx.workspaceId && r.user_id === ctx.user.id);
  if (existing) update('user_disclosure_pref', existing.id, { level, updated_at: new Date().toISOString() });
  else insert('user_disclosure_pref', { workspace_id: ctx.workspaceId, user_id: ctx.user.id, level, updated_at: new Date().toISOString() });
  return json({ level });
});

// 导航按层级过滤（前端不硬编码）
get('/api/v1/nav', (ctx) => {
  const level = (ctx.query.get('disclosure_level') ?? currentLevel(ctx)) as Level;
  const eff = effectiveLevel(level);
  const allItems = [
    { id: 'home', path: '/', kind: 'page' },
    { id: 'brand', path: '/brand/:brandId', kind: 'page' },
    { id: 'competitors', path: '/competitors', kind: 'page' },
    { id: 'account', path: '/account', kind: 'page' },
    { id: 'market', path: '/market', kind: 'module' },
    { id: 'finance', path: '/finance', kind: 'module' },
    { id: 'ads', path: '/ads', kind: 'module' },
    { id: 'agents', path: '/agents', kind: 'module' },
    { id: 'attribution', path: '/attribution', kind: 'module' },
    { id: 'facts', path: '/facts', kind: 'module' },
  ];
  const items = eff === 'ly2' ? allItems : allItems.filter((i) => i.kind === 'page');
  return json({ disclosure_level: eff, nav: items });
});

// EXM-03: EZ-01 首页（无术语、无导航）
get('/api/v1/minimal/landing', (ctx) => {
  const level = currentLevel(ctx);
  return json({
    level,
    headline: '看看 AI 回答里，有没有提到你',
    subline: '贴上你的网址，几秒钟看清楚',
    trust_line: '只看可核验的公开事实，不给主观分数，不下因果结论',
    cta: '免费体检',
  });
});

// EXM-04: EZ-02 一句话报告 + 三盏灯（无汇总分）
get('/api/v1/minimal/brand/:brandId/one-line', (ctx) => {
  const level = currentLevel(ctx);
  const brandId = Number(ctx.params.brandId);
  if (!isFlagOn('aeo_minimal_ui_20261126')) {
    // LY-2 / flag off：返回第六批全量组件标识（逐字节回退由前端保证）
    return json({ level: 'ly2', expert_view: 'BrandVisibility', brand_id: brandId });
  }
  const observations = find('answer_observation', (r) => r.brand_id === brandId);
  const build = (dim: 'mention' | 'recommendation' | 'link') => ({
    hits: observations.filter((o) => o.dimension === dim && o.hit === true && o.citation_kind === 'verified').length,
    nValid: observations.filter((o) => o.dimension === dim && o.citation_kind === 'verified').length,
    evidenceAnswerRefs: observations.filter((o) => o.dimension === dim && o.answer_ref).map((o) => o.answer_ref as string),
  });
  const lights = classifyThree({ mention: build('mention'), recommendation: build('recommendation'), link: build('link') }, ctx.workspaceId);
  validateNoAggregate(lights as unknown as Record<string, unknown>);

  const nValid = observations.filter((o) => o.citation_kind === 'verified').length;
  const sentence = nValid === 0
    ? '还没测到，先做一次体检吧'
    : `这次看了 ${nValid} 次有效回答，AI 提到你 ${build('mention').hits} 次`;
  return json({
    level,
    brand_id: brandId,
    sentence: translate(sentence, level).text,
    lights: {
      light_mention: lights.light_mention,
      light_recommendation: lights.light_recommendation,
      light_link: lights.light_link,
    },
    unknown_text: NOT_MEASURED,
    source_ref: observations[0]?.answer_ref ?? null,
    // 禁止：traffic_overall / visibility_score / score
  });
});

// EXM-05: EZ-03 三张改善卡（按 priority_rank 取前三，白话文案）
get('/api/v1/minimal/brand/:brandId/improvements', (ctx) => {
  const level = currentLevel(ctx);
  const brandId = Number(ctx.params.brandId);
  const rows = find('improvement_lever', (r) => r.brand_id === brandId)
    .sort((a, b) => (a.priority_rank as number) - (b.priority_rank as number)).slice(0, 3);
  const cards = rows.map((r) => {
    const phrase = customerText(r.internal_name as string, level);
    return {
      rank: r.priority_rank,
      text: phrase.text,
      fallback: phrase.fallback,
      source_ref: r.source_ref ?? null,
    };
  });
  return json({ level, cards, more_count: find('improvement_lever', (r) => r.brand_id === brandId).length - cards.length });
});

// EXM-09: LY-1 为什么（服务端白话 + answer_ref 入口）
get('/api/v1/minimal/why', (ctx) => {
  const subject = ctx.query.get('subject') ?? 'sentence';
  const level = currentLevel(ctx);
  if (!isFlagOn('aeo_minimal_ui_20261126')) throw new HttpError(404, 'flag_off');
  const answerRef = ctx.query.get('answer_ref') ?? null;
  if (!answerRef) {
    return json({ level: 'ly1', subject, blocked: true, text: NO_SOURCE_BLOCK, answer_ref: null });
  }
  const text = translate('这次在 20 个问题里查了你，有效回答里被提到若干次', level === 'ly2' ? 'ly2' : 'ly1').text;
  return json({
    level: 'ly1', subject, blocked: false, text,
    effective_note: '“有效回答”指有原始来源、能核对的回答；没有来源的数字不算数',
    answer_ref: answerRef,
    source_url: `/api/v1/attribution/answers/${answerRef}`,
  });
});

// EXM-08: EZ-07 前后对比（必带非因果声明）
get('/api/v1/minimal/brand/:brandId/before-after', (ctx) => {
  const level = currentLevel(ctx);
  const brandId = Number(ctx.params.brandId);
  const points = find('observation_point', (r) => r.brand_id === brandId).sort((a, b) => String(a.at).localeCompare(String(b.at)));
  return json({
    level, brand_id: brandId,
    points: points.map((p) => ({ at: p.at, label: p.label, value: p.value })),
    disclaimer: TWO_OBSERVATIONS_NOT_CAUSAL,
    // 禁止：improvement_pct / uplift / because_we
  });
});

// EXM-07: EZ-05 变化卡 / EZ-06 套餐卡
get('/api/v1/minimal/watch-list', (ctx) => {
  return json({ level: currentLevel(ctx), items: [
    { text: '有人开始在前几条回答里提到你的对手了', source_ref: 'seed_watch_1' },
  ] });
});

get('/api/v1/minimal/plan-summary', (ctx) => {
  return json({ level: currentLevel(ctx), text: '免费看清楚现状；升级可以持续看变化、自动整理证据。详细清单在完整数据里。' });
});

// EXM-06: EZ-04 改法确认（复用第六批状态机）
post('/api/v1/minimal/change-proposals', (ctx) => {
  if (!isFlagOn('aeo_minimal_ui_20261126')) throw new HttpError(404, 'flag_off');
  return json(createProposal({
    brandId: Number(ctx.body.brand_id), changeType: String(ctx.body.change_type ?? 'content'),
    proposedBy: ctx.user.id, payload: ctx.body.payload ?? {}, priorityRank: ctx.body.priority_rank as number | undefined,
  }), 201);
});

post('/api/v1/minimal/change-proposals/:id/approve', (ctx) => {
  return json(approveProposal(Number(ctx.params.id), ctx.user));
});

get('/api/v1/minimal/constants', (ctx) => {
  return json({
    TWO_OBSERVATIONS_NOT_CAUSAL, NO_SOURCE_BLOCK, EXPERT_GATE_LABEL, NOT_MEASURED,
  });
});
