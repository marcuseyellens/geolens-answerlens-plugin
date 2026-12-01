import { insert, findOne, update } from '../db/store.js';
import { APPROVAL_REQUIRED_6 } from '../constants.js';

export type ProposalStatus = 'proposed' | 'approved' | 'rejected' | 'published';

export class HttpError extends Error {
  constructor(public status: number, message: string, public code?: string) { super(message); }
}

// 变更提议状态机 DC-5 / INV-2：proposed → approved → published；无直接边；非人批准 403
export function createProposal(input: {
  brandId: number; changeType: string; proposedBy: string; payload: unknown; priorityRank?: number;
}) {
  if ('approved_by' in (input as Record<string, unknown>)) {
    throw new HttpError(400, 'approved_by 不可由请求体指定');
  }
  return insert('content_change_proposal', {
    brand_id: input.brandId,
    change_type: input.changeType,
    proposed_by: input.proposedBy,
    payload: input.payload,
    priority_rank: input.priorityRank ?? null,
    status: 'proposed',
    approved_by: null,
    decided_at: null,
    reason: null,
    published_at: null,
  });
}

export function approveProposal(id: number, actor: { isHuman: boolean; id: string }) {
  const row = findOne<{ status: ProposalStatus }>('content_change_proposal', (r) => r.id === id);
  if (!row) throw new HttpError(404, 'proposal not found');
  if (!actor.isHuman) throw new HttpError(403, 'non-human approval forbidden', 'non_human_approver');
  if (row.status !== 'proposed') throw new HttpError(409, `cannot approve from ${row.status}`, 'invalid_transition');
  return update('content_change_proposal', id, {
    status: 'approved', approved_by: actor.id, decided_at: new Date().toISOString(),
  });
}

export function publishProposal(id: number) {
  const row = findOne<{ status: ProposalStatus }>('content_change_proposal', (r) => r.id === id);
  if (!row) throw new HttpError(404, 'proposal not found');
  // proposed → published 无直接边（409 approval_required）
  if (row.status !== 'approved') {
    throw new HttpError(409, APPROVAL_REQUIRED_6, 'approval_required');
  }
  return update('content_change_proposal', id, { status: 'published', published_at: new Date().toISOString() });
}

export function rejectProposal(id: number, reason: string) {
  const row = findOne<{ status: ProposalStatus }>('content_change_proposal', (r) => r.id === id);
  if (!row) throw new HttpError(404, 'proposal not found');
  if (row.status !== 'proposed') throw new HttpError(409, `cannot reject from ${row.status}`, 'invalid_transition');
  return update('content_change_proposal', id, { status: 'rejected', reason });
}
