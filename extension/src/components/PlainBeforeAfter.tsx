import { Activity } from 'lucide-react';
import { TWO_OBSERVATIONS_NOT_CAUSAL } from '../shared/constants.js';

interface Point { at: string; label: string; value: number }
interface Props { points: Point[]; disclaimer?: string }

// EZ-07 前后对比：固定非因果声明，无 improvement_pct/uplift（DC-M-4 / INV-M-5）
export function PlainBeforeAfter({ points, disclaimer = TWO_OBSERVATIONS_NOT_CAUSAL }: Props) {
  const max = Math.max(1, ...points.map((p) => p.value));
  return (
    <section className="rounded-card border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-3" data-testid="before-after">
      <div className="flex items-center gap-2">
        <Activity className="w-5 h-5 text-primary" />
        <h2 className="text-sm font-semibold text-ink dark:text-slate-100">有没有变好</h2>
      </div>
      <div className="flex items-end gap-4 h-20">
        {points.map((p) => (
          <div key={p.at} className="flex flex-col items-center gap-1 flex-1">
            <span className="text-xs font-mono text-ink dark:text-slate-200">{p.value}</span>
            <div className="w-full bg-primary/20 rounded-t-tight" style={{ height: `${(p.value / max) * 48}px` }} />
            <span className="text-[11px] text-muted">{p.label}</span>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-muted dark:text-slate-400 border-t border-slate-100 dark:border-slate-700 pt-2" data-testid="non-causal-disclaimer">
        {disclaimer}
      </p>
    </section>
  );
}
