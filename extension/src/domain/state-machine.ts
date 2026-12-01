import type { ApprovalState, CampaignState, ActionTier } from './enums.js';
import { FORBIDDEN_ACTIONS } from './constants.js';

// 写操作门禁：动作三级 + 审批状态机（INV-X-5/6/8）
export interface StateResult { ok: boolean; state?: ApprovalState | CampaignState; code?: number; reason?: string }

export function classifyAction(actionType: string): ActionTier {
  if ((FORBIDDEN_ACTIONS as readonly string[]).includes(actionType)) return 'irreversible';
  if (['read', 'search', 'audit', 'export'].includes(actionType)) return 'read_only';
  return 'draft';
}

// send/delete 恒 forbidden：任何批准都不放行（INV-X-5）
export function isForbidden(actionType: string): boolean {
  return (FORBIDDEN_ACTIONS as readonly string[]).includes(actionType);
}

// 审批状态边：pending→published 无直接边（409）；非人批准 403
const APPROVAL_EDGES: Record<ApprovalState, ApprovalState[]> = {
  pending: ['approved', 'rejected', 'expired'],
  approved: ['published', 'revoked'],
  rejected: [],
  expired: [],
  revoked: [],
  published: [],
};

export function canApprovalTransition(from: ApprovalState, to: ApprovalState): boolean {
  return APPROVAL_EDGES[from]?.includes(to) ?? false;
}

export function decideApproval(
  from: ApprovalState, actionType: string, actorKind: 'human' | 'agent',
  target: ApprovalState,
): StateResult {
  if (isForbidden(actionType)) return { ok: false, code: 403, reason: 'forbidden_action' };
  if (actorKind !== 'human') return { ok: false, code: 403, reason: 'approval_required_human' };
  if (from === 'pending' && (target as string) === 'published') {
    return { ok: false, code: 409, reason: 'approval_required' };
  }
  if (!canApprovalTransition(from, target)) return { ok: false, code: 409, reason: 'invalid_transition' };
  return { ok: true, state: target };
}

// 广告状态机：批准只到 paused_live，无自动投放端点（INV-X-6）
const CAMPAIGN_EDGES: Record<CampaignState, CampaignState[]> = {
  draft: ['pending_approval', 'rejected'],
  pending_approval: ['paused_live', 'rejected'],
  paused_live: ['live'],
  live: [],
  rejected: [],
};

export function canCampaignTransition(from: CampaignState, to: CampaignState): boolean {
  if (from === 'draft' && to === 'live') return false;
  if (from === 'pending_approval' && to === 'live') return false;
  return CAMPAIGN_EDGES[from]?.includes(to) ?? false;
}

export function advanceCampaign(from: CampaignState, to: CampaignState, trigger: 'approval' | 'manual_enable'): StateResult {
  if (trigger === 'approval' && to === 'live') return { ok: false, code: 409, reason: 'manual_enable_only' };
  if (!canCampaignTransition(from, to)) return { ok: false, code: 409, reason: 'invalid_transition' };
  return { ok: true, state: to };
}

// 白空格双条件：两条件同时成立才 gap；unknown 灰卡不等于 red（INV-X-3）
export function evalGap(uncontested: boolean | null, highDemand: boolean | null): 'gap' | 'no_gap' | 'unknown' {
  if (uncontested === true && highDemand === true) return 'gap';
  if (uncontested === false || highDemand === false) return 'no_gap';
  return 'unknown';
}

// figure check 五态：无来源标黄 + 阻断（INV-X / DC-X-5）
export function figureStatus(sourceAppears: boolean, declared?: 'actual' | 'budget' | 'forecast' | 'ai_estimate'): 'actual' | 'unverified' | 'budget' | 'forecast' | 'ai_estimate' {
  if (!sourceAppears) return 'unverified';
  return declared ?? 'actual';
}

// 确定性算术：同一输入结果恒定（EXB-12），不用 LLM 发明数字
export function safeArithmetic(nums: number[], op: '+' | '-' | '*' | '/'): number | null {
  if (nums.length === 0) return null;
  if (op === '/') {
    if (nums.some((n) => n === 0)) return null;
    return nums.slice(1).reduce((a, b) => a / b, nums[0]);
  }
  if (op === '-') return nums.slice(1).reduce((a, b) => a - b, nums[0]);
  if (op === '*') return nums.reduce((a, b) => a * b, 1);
  return nums.reduce((a, b) => a + b, 0);
}
