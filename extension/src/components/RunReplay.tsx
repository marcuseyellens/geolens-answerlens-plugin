import { Download, EyeOff } from 'lucide-react';
import { DENOMINATOR_SPLIT } from '../shared/constants.js';

interface Span { span_type: string; status: string; evidence_ref: string | null; decided_by?: string | null; decision?: string | null }
interface Props {
  executionId: string;
  spans: Span[];
  metrics: { call_success_rate: number | null; task_completion_rate: number | null };
  onExport: () => void;
}

// EXD-10 RunReplay：双分母分列、人工确认 span、execution ID 串联、evidence_ref 空禁回放
export function RunReplay({ executionId, spans, metrics, onExport }: Props) {
  const hasMissingEvidence = spans.some((s) => !s.evidence_ref);
  const humanSpans = spans.filter((s) => s.span_type === 'human_confirmation');
  return (
    <section className="space-y-4" data-testid="run-replay">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink dark:text-slate-100">运行回放</h2>
        <span className="font-mono text-[10px] text-muted">execution: {executionId}</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-tight border border-slate-200 dark:border-slate-700 p-3">
          <p className="text-[11px] text-muted">每次调用成功</p>
          <p className="text-lg font-mono text-ink dark:text-slate-100">{metrics.call_success_rate === null ? '—' : `${(metrics.call_success_rate * 100).toFixed(0)}%`}</p>
        </div>
        <div className="rounded-tight border border-slate-200 dark:border-slate-700 p-3">
          <p className="text-[11px] text-muted">事情办成</p>
          <p className="text-lg font-mono text-ink dark:text-slate-100">{metrics.task_completion_rate === null ? '—' : `${(metrics.task_completion_rate * 100).toFixed(0)}%`}</p>
        </div>
      </div>
      <p className="text-[11px] text-muted">{DENOMINATOR_SPLIT}</p>

      <ol className="space-y-1">
        {spans.map((s, i) => (
          <li key={i} className="flex items-center gap-2 text-xs rounded-tight bg-slate-50 dark:bg-slate-800 p-2">
            <span className="font-mono text-muted w-5">{i + 1}</span>
            <span className="flex-1 text-slate-700 dark:text-slate-200">{s.span_type}</span>
            {s.span_type === 'human_confirmation' && <span className="text-[10px] text-amber-600">人工确认 {s.decided_by ?? ''}</span>}
            <span className={`text-[10px] ${s.status === 'success' ? 'text-green-600' : 'text-red-500'}`}>{s.status}</span>
          </li>
        ))}
      </ol>
      {humanSpans.length > 0 && <p className="text-[11px] text-muted">已记录 {humanSpans.length} 个人工确认节点（等待/决定/改动）</p>}

      <div className="flex gap-2">
        <button onClick={onExport} disabled={hasMissingEvidence} className="cursor-pointer inline-flex items-center gap-1 rounded-tight bg-primary text-white text-xs px-3 py-2 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-primary">
          {hasMissingEvidence ? <EyeOff className="w-3 h-3" /> : <Download className="w-3 h-3" />}
          {hasMissingEvidence ? '真实证据缺失，禁止回放' : '导出失败 trace 为回归用例'}
        </button>
      </div>
    </section>
  );
}
