import { BarChart3 } from 'lucide-react';

interface Dim { n_valid: number; hits: number; hit_rate: number | null; ghost_count: number }
interface Props {
  dimensions: Record<string, Dim>;
  ghostCitationRate: number | null;
}

// EXD-03 多维对比：三态分列、份额非分数、无综合分
export function MultiDimCompare({ dimensions, ghostCitationRate }: Props) {
  const rows = Object.entries(dimensions);
  return (
    <section className="space-y-3" data-testid="multi-dim-compare">
      <div className="flex items-center gap-2">
        <BarChart3 className="w-5 h-5 text-primary" />
        <h2 className="text-sm font-semibold text-ink dark:text-slate-100">多维对比（按提问方式分开看）</h2>
      </div>
      <div className="overflow-x-auto rounded-tight border border-slate-200 dark:border-slate-700">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800 text-muted">
            <tr><th className="text-left p-2">维度</th><th className="text-left p-2">有效回答</th><th className="text-left p-2">命中</th><th className="text-left p-2">来源不明（单列）</th></tr>
          </thead>
          <tbody>
            {rows.map(([dim, d]) => (
              <tr key={dim} className="border-t border-slate-100 dark:border-slate-700">
                <td className="p-2 font-mono text-slate-700 dark:text-slate-200">{dim}</td>
                <td className="p-2 font-mono">{d.n_valid}</td>
                <td className="p-2 font-mono">{d.hits}</td>
                <td className="p-2 font-mono text-amber-600">{d.ghost_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-muted">来源不明占比 {ghostCitationRate !== null ? `${(ghostCitationRate * 100).toFixed(0)}%` : '—'}（单独呈现，不并入任何总分）</p>
    </section>
  );
}
