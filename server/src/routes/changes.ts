import { get, post, json } from '../http.js';
import { isFlagOn } from '../flags.js';
import { HttpError } from '../domain/proposal.js';
import { createProposal, approveProposal, publishProposal, rejectProposal } from '../domain/proposal.js';
import { find, findOne } from '../db/store.js';
import { insert } from '../db/store.js';

// EXD-02 / 05: 白空格与意图分组
get('/api/v1/competitors/:brandId/gaps', (ctx) => {
  if (!isFlagOn('aeo_seven_products_20261123')) return json({ gaps: [] });
  const brandId = Number(ctx.params.brandId);
  return json({
    gaps: find('intent_gap', (r) => r.brand_id === brandId).sort((a, b) => {
      const aw = a.is_white_gap ? 1 : 0, bw = b.is_white_gap ? 1 : 0;
      return bw - aw;
    }),
  });
});

post('/api/v1/competitors/gaps/:id/convert', (ctx) => {
  const id = Number(ctx.params.id);
  const gap = findOne('intent_gap', (r) => r.id === id);
  if (!gap) throw new HttpError(404, 'gap not found');
  const proposal = createProposal({
    brandId: gap.brand_id as number,
    changeType: 'content',
    proposedBy: ctx.user.id,
    payload: { gap_id: id, intent_cluster: gap.intent_cluster },
  });
  // 写操作走 DC-5 门禁（只提议，不自动生效）
  return json({ ...gap, converted_task_id: proposal.id, status: 'assigned' });
});

get('/api/v1/competitors/:brandId/answer-share', (ctx) => {
  if (!isFlagOn('aeo_seven_products_20261123')) return json({ shares: [] });
  const brandId = Number(ctx.params.brandId);
  return json({ shares: find('answer_share_snapshot', (r) => r.brand_id === brandId) });
});

get('/api/v1/competitors/:brandId/ad-spots', (ctx) => {
  if (!isFlagOn('aeo_seven_products_20261123')) return json({ ad_spots: [] });
  const brandId = Number(ctx.params.brandId);
  return json({ ad_spots: find('ai_ad_spot', (r) => r.brand_id === brandId) });
});

get('/api/v1/facts/:brandId/intent-groups', (ctx) => {
  if (!isFlagOn('aeo_seven_products_20261123')) return json({ groups: [] });
  const brandId = Number(ctx.params.brandId);
  const groups = new Map<string, unknown[]>();
  for (const g of find('intent_gap', (r) => r.brand_id === brandId)) {
    const key = g.intent_cluster as string;
    groups.set(key, [...(groups.get(key) ?? []), g]);
  }
  return json({ groups: Object.fromEntries(groups) }); // /facts 内嵌视图，非 /prompts
});

// EXD-06: 变更提议状态机
post('/api/v1/changes/proposals', (ctx) => {
  if (!isFlagOn('aeo_seven_products_20261123')) throw new HttpError(404, 'flag_off');
  const proposal = createProposal({
    brandId: Number(ctx.body.brand_id),
    changeType: String(ctx.body.change_type ?? 'content'),
    proposedBy: String(ctx.body.proposed_by ?? ctx.user.id),
    payload: ctx.body.payload ?? {},
    priorityRank: ctx.body.priority_rank as number | undefined,
  });
  return json(proposal, 201);
});

post('/api/v1/changes/proposals/:id/approve', (ctx) => {
  return json(approveProposal(Number(ctx.params.id), ctx.user));
});

post('/api/v1/changes/proposals/:id/reject', (ctx) => {
  return json(rejectProposal(Number(ctx.params.id), String(ctx.body.reason ?? '')));
});

post('/api/v1/changes/proposals/:id/publish', (ctx) => {
  if (!isFlagOn('aeo_seven_products_20261123')) throw new HttpError(404, 'flag_off');
  return json(publishProposal(Number(ctx.params.id)));
});

get('/api/v1/changes/proposals', (ctx) => {
  return json({ proposals: find('content_change_proposal', (r) => !ctx.query.get('brand_id') || r.brand_id === Number(ctx.query.get('brand_id'))) });
});

// EXD-11: 技术审计摘要（报告附件，无前台页）
get('/api/v1/reports/:id/audit-summary', (ctx) => {
  if (!isFlagOn('aeo_seven_products_20261123')) throw new HttpError(404, 'flag_off');
  return json({
    report_id: ctx.params.id,
    summary: '技术就绪审计摘要：结构化数据完整度、抓取可达性、答案引用可溯源性（附件形式交付）',
    attachment: true,
  });
});
