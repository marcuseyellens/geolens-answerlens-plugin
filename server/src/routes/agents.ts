import { get, post, put, json } from '../http.js';
import { isFlagOn } from '../flags.js';
import { HttpError } from '../domain/proposal.js';
import {
  createAgent, buildAgent, startReview, editInstruction, approveInstruction,
  launchAgent, requestPermission, decidePermission, setAccountIsolation,
  visibleAccounts, listCommitments,
} from '../domain/agent.js';
import { getTrace, getMetrics, recordSpan, exportRegression } from '../domain/observability.js';
import { find, insert } from '../db/store.js';

function guard() { if (!isFlagOn('aeo_seven_products_20261123')) throw new HttpError(404, 'flag_off'); }

// EXD-07: Agent 四步构建
post('/api/v1/agents', (ctx) => {
  guard();
  return json(createAgent({
    brandId: Number(ctx.body.brand_id), name: String(ctx.body.name ?? ''),
    roleType: String(ctx.body.role_type ?? 'custom'), description: String(ctx.body.description ?? ''),
    sourceBinding: ctx.body.source_binding ?? {},
  }), 201);
});

post('/api/v1/agents/:id/build', (ctx) => {
  guard();
  return json(buildAgent(Number(ctx.params.id), (ctx.body.instructions ?? []) as never[], (ctx.body.source_binding ?? {}) as Record<string, unknown>));
});

post('/api/v1/agents/:id/review', (ctx) => { guard(); return json(startReview(Number(ctx.params.id))); });

put('/api/v1/agents/:id/instructions/:seq', (ctx) => {
  guard();
  return json(editInstruction(Number(ctx.params.id), Number(ctx.params.seq), String(ctx.body.text ?? '')));
});

post('/api/v1/agents/:id/instructions/:seq/approve', (ctx) => {
  guard();
  return json(approveInstruction(Number(ctx.params.id), Number(ctx.params.seq)));
});

post('/api/v1/agents/:id/launch', (ctx) => { guard(); return json(launchAgent(Number(ctx.params.id))); });

// EXD-08: 权限逐次批准 + 账户隔离
post('/api/v1/agents/:id/permission-request', (ctx) => {
  guard();
  return json(requestPermission(Number(ctx.params.id), String(ctx.body.scope ?? ''), String(ctx.body.resource_ref ?? ''), ctx.user));
});

post('/api/v1/agents/:id/permission-decide', (ctx) => {
  guard();
  return json(decidePermission(Number(ctx.params.id), String(ctx.body.scope ?? ''), String(ctx.body.resource_ref ?? ''), ctx.body.decision === 'deny' ? 'deny' : 'allow', ctx.user));
});

put('/api/v1/agents/:id/accounts/:ref/isolation', (ctx) => {
  guard();
  return json(setAccountIsolation(Number(ctx.params.id), ctx.params.ref, ctx.body.hidden === true));
});

get('/api/v1/agents/:id/accounts/visible', (ctx) => {
  guard();
  const candidates = (ctx.query.get('candidates') ?? '').split(',').filter(Boolean);
  return json({ accounts: visibleAccounts(Number(ctx.params.id), candidates) });
});

get('/api/v1/agents/:id/grants', (ctx) => {
  guard();
  return json({ grants: find('agent_permission_grant', (r) => r.agent_id === Number(ctx.params.id)) });
});

// EXD-09: 承诺账本（只读）
get('/api/v1/agents/:id/commitments', (ctx) => {
  guard();
  const agent = find('customer_agent', (r) => r.id === Number(ctx.params.id))[0];
  return json({ commitments: agent ? listCommitments(agent.brand_id as number) : [] });
});

// 测试种子：抽取承诺（受控写入路径）
post('/api/v1/agents/:id/commitments/extract', (ctx) => {
  guard();
  const agent = find('customer_agent', (r) => r.id === Number(ctx.params.id))[0];
  if (!agent) throw new HttpError(404, 'agent not found');
  return json(insert('commitment_ledger', {
    brand_id: agent.brand_id, source_ref: String(ctx.body.source_ref ?? 'seed'),
    commitment_text: String(ctx.body.text ?? ''), owner: ctx.body.owner ?? null,
    due_at: ctx.body.due_at ?? null, cluster_key: ctx.body.cluster_key ?? null,
    status: 'extracted', settled_at: null, extracted_at: new Date().toISOString(),
  }), 201);
});

// EXD-10: trace / 双分母 / 禁 mock
post('/api/v1/agents/runs/span', (ctx) => {
  guard();
  const b = ctx.body;
  return json(recordSpan({
    executionId: String(b.execution_id ?? ''), agentId: Number(b.agent_id),
    promptVersion: String(b.prompt_version ?? ''), modelVersion: String(b.model_version ?? ''),
    spanType: String(b.span_type ?? 'model'), status: (b.status ?? 'success') as never,
    evidenceRef: b.evidence_ref as string | null | undefined, taskSuccess: b.task_success as boolean | undefined,
    decidedBy: b.decided_by as string | undefined, decision: b.decision as string | undefined,
    changedAfter: b.changed_after as string | undefined,
  }), 201);
});

get('/api/v1/agents/runs/:execId/trace', (ctx) => { guard(); return json(getTrace(ctx.params.execId)); });
get('/api/v1/agents/runs/:execId/metrics', (ctx) => { guard(); return json(getMetrics(ctx.params.execId)); });
post('/api/v1/agents/runs/:execId/export-regression', (ctx) => { guard(); return json(exportRegression(ctx.params.execId)); });
