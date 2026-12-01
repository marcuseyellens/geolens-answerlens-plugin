import { insert, find, findOne } from '../db/store.js';
import { HttpError } from './proposal.js';
import { DENOMINATOR_SPLIT } from '../constants.js';

// 双分母 DC-8 / INV-6/7/8
export interface SpanInput {
  executionId: string;
  agentId: number;
  promptVersion: string;
  modelVersion: string;
  spanType: string;
  status: 'success' | 'failure' | 'retry' | 'pending';
  evidenceRef?: string | null;
  taskSuccess?: boolean;
  latencyMs?: number;
  decidedBy?: string;
  decision?: string;
  changedAfter?: string;
}

export function recordSpan(input: SpanInput) {
  if (!input.promptVersion || !input.modelVersion) {
    throw new HttpError(400, 'prompt_version / model_version required for attribution', 'missing_attribution');
  }
  let trace = findOne<{ execution_id: string }>('agent_trace', (r) => r.execution_id === input.executionId);
  if (!trace) {
    trace = insert('agent_trace', {
      execution_id: input.executionId,
      agent_id: input.agentId,
      prompt_version: input.promptVersion,
      model_version: input.modelVersion,
      task_success: input.taskSuccess ?? null,
      started_at: new Date().toISOString(),
      ended_at: null,
    });
  }
  const seq = find('agent_span', (r) => r.trace_id === trace!.id).length + 1;
  return insert('agent_span', {
    trace_id: trace.id,
    seq,
    span_type: input.spanType,
    status: input.status,
    evidence_ref: input.evidenceRef ?? null,
    latency_ms: input.latencyMs ?? null,
    decided_by: input.decidedBy ?? null,
    decision: input.decision ?? null,
    changed_after: input.changedAfter ?? null,
  });
}

export function getTrace(executionId: string) {
  const traces = find('agent_trace', (r) => r.execution_id === executionId);
  const traceIds = new Set(traces.map((t) => t.id));
  const spans = find('agent_span', (r) => traceIds.has(r.trace_id as number)).sort((a, b) => {
    const ta = traces.find((t) => t.id === a.trace_id)!;
    const tb = traces.find((t) => t.id === b.trace_id)!;
    const tc = String(ta.started_at).localeCompare(String(tb.started_at));
    return tc !== 0 ? tc : (a.seq as number) - (b.seq as number);
  });
  return { execution_id: executionId, traces, spans };
}

// 两分母分列，禁止合成字段
export function getMetrics(executionId: string) {
  const traces = find<{ task_success: boolean | null }>('agent_trace', (r) => r.execution_id === executionId);
  const traceIds = new Set(traces.map((t) => t.id));
  const spans = find<{ status: string }>('agent_span', (r) => traceIds.has(r.trace_id as number));
  const totalCalls = spans.length;
  const successCalls = spans.filter((s) => s.status === 'success').length;
  const totalTasks = traces.length;
  const successTasks = traces.filter((t) => t.task_success === true).length;
  return {
    execution_id: executionId,
    call_success_rate: totalCalls > 0 ? successCalls / totalCalls : null,
    task_completion_rate: totalTasks > 0 ? successTasks / totalTasks : null,
    note: DENOMINATOR_SPLIT,
    // 禁止：overall_success / combined_success
  };
}

export function canReplay(executionId: string): boolean {
  const trace = getTrace(executionId);
  return trace.spans.length > 0 && trace.spans.every((s) => Boolean(s.evidence_ref));
}

export function exportRegression(executionId: string) {
  if (!canReplay(executionId)) {
    throw new HttpError(409, '真实证据缺失，禁止回放', 'no_evidence');
  }
  const trace = getTrace(executionId);
  return {
    execution_id: executionId,
    case: {
      spans: trace.spans.map((s) => ({ span_type: s.span_type, status: s.status, evidence_ref: s.evidence_ref })),
    },
  };
}
