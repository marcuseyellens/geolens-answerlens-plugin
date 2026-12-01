import { insert, find, findOne, update, all } from '../db/store.js';
import { FORBIDDEN_SCOPES, FORBIDDEN_SCOPE } from '../constants.js';
import { HttpError } from './proposal.js';

export type AgentStep = 'described' | 'built' | 'reviewing' | 'approved' | 'live';
export type GrantDecision = 'granted_once' | 'denied' | 'forbidden';

// Agent 四步状态机 DC-6 / INV-3
export function createAgent(input: { brandId: number; name: string; roleType: string; description: string; sourceBinding: unknown }) {
  return insert('customer_agent', {
    brand_id: input.brandId,
    name: input.name,
    role_type: input.roleType,
    description: input.description,
    approval_step: 'described',
    source_binding: input.sourceBinding,
    orchestrator_config: null,
    live_at: null,
  });
}

export function buildAgent(agentId: number, instructions: Array<{ seq: number; text: string; sourceRef?: string }>, sourceBinding: Record<string, unknown>) {
  const agent = findOne('customer_agent', (r) => r.id === agentId);
  if (!agent) throw new HttpError(404, 'agent not found');

  // never made up：指令引用的页面/文档必须在 source_binding 中存在（TC-D-10）
  const bindingText = JSON.stringify(sourceBinding);
  for (const ins of instructions) {
    if (ins.sourceRef && !bindingText.includes(ins.sourceRef)) {
      throw new HttpError(422, `instruction references unknown source: ${ins.sourceRef}`, 'never_made_up');
    }
  }
  for (const ins of instructions) {
    insert('agent_instruction', {
      agent_id: agentId, seq: ins.seq, text: ins.text, approved: false, edited_by_human: false,
    });
  }
  return update('customer_agent', agentId, { approval_step: 'built' });
}

export function startReview(agentId: number) {
  const agent = findOne<{ approval_step: AgentStep }>('customer_agent', (r) => r.id === agentId);
  if (!agent) throw new HttpError(404, 'agent not found');
  if (agent.approval_step !== 'built') throw new HttpError(409, `cannot review from ${agent.approval_step}`, 'invalid_transition');
  return update('customer_agent', agentId, { approval_step: 'reviewing' });
}

export function editInstruction(agentId: number, seq: number, text: string) {
  const ins = findOne('agent_instruction', (r) => r.agent_id === agentId && r.seq === seq);
  if (!ins) throw new HttpError(404, 'instruction not found');
  return update('agent_instruction', ins.id, { text, approved: false, edited_by_human: true });
}

export function approveInstruction(agentId: number, seq: number) {
  const ins = findOne('agent_instruction', (r) => r.agent_id === agentId && r.seq === seq);
  if (!ins) throw new HttpError(404, 'instruction not found');
  return update('agent_instruction', ins.id, { approved: true });
}

export function launchAgent(agentId: number) {
  const agent = findOne<{ approval_step: AgentStep }>('customer_agent', (r) => r.id === agentId);
  if (!agent) throw new HttpError(404, 'agent not found');
  const instructions = find<{ approved: boolean }>('agent_instruction', (r) => r.agent_id === agentId);
  if (instructions.some((i) => !i.approved)) {
    throw new HttpError(409, 'instructions_not_approved', 'instructions_not_approved');
  }
  if (agent.approval_step !== 'reviewing' && agent.approval_step !== 'approved') {
    throw new HttpError(409, `cannot launch from ${agent.approval_step}`, 'invalid_transition');
  }
  return update('customer_agent', agentId, { approval_step: 'live', live_at: new Date().toISOString() });
}

// 权限逐次批准 DC-7 / INV-4：send/delete 恒 forbidden
export function requestPermission(agentId: number, scope: string, resourceRef: string, actor: { isHuman: boolean; id: string }) {
  if ((FORBIDDEN_SCOPES as readonly string[]).includes(scope)) {
    // 不写 grant、不弹窗
    return { decision: 'forbidden' as GrantDecision, message: FORBIDDEN_SCOPE };
  }
  // 模拟：返回 pending_grant，由 decide 接口落库（每次请求都需重新批准）
  return { decision: 'pending_grant', scope, resourceRef, requestedBy: actor.id };
}

export function decidePermission(agentId: number, scope: string, resourceRef: string, decision: 'allow' | 'deny', actor: { isHuman: boolean; id: string }) {
  if ((FORBIDDEN_SCOPES as readonly string[]).includes(scope)) {
    return insert('agent_permission_grant', {
      agent_id: agentId, scope, resource_ref: resourceRef, decision: 'forbidden',
      decided_by: actor.id, decided_at: new Date().toISOString(),
    });
  }
  if (!actor.isHuman) throw new HttpError(403, 'non-human cannot decide permission');
  return insert('agent_permission_grant', {
    agent_id: agentId, scope, resource_ref: resourceRef,
    decision: decision === 'allow' ? 'granted_once' : 'denied',
    decided_by: actor.id, decided_at: new Date().toISOString(),
  });
}

export function setAccountIsolation(agentId: number, accountRef: string, hidden: boolean) {
  const existing = findOne('agent_account_isolation', (r) => r.agent_id === agentId && r.account_ref === accountRef);
  if (existing) return update('agent_account_isolation', existing.id, { hidden_from_agents: hidden });
  return insert('agent_account_isolation', {
    agent_id: agentId, account_ref: accountRef, hidden_from_agents: hidden,
  });
}

export function visibleAccounts(agentId: number, candidates: string[]): string[] {
  const hidden = new Set(
    find<{ account_ref: string; hidden_from_agents: boolean }>('agent_account_isolation', (r) => r.agent_id === agentId && r.hidden_from_agents === true)
      .map((r) => String(r.account_ref)),
  );
  return candidates.filter((c) => !hidden.has(c));
}

// 承诺账本：只读（无通用 update/delete）
export function listCommitments(brandId: number) {
  return all('commitment_ledger').filter((r) => r.brand_id === brandId);
}
