import { ExternalLink, ShieldAlert } from 'lucide-react';
import { NO_SOURCE_BLOCK } from '../shared/constants.js';

interface Citation {
  id: number; answer_ref: string | null; domain: string; url: string | null;
  verbatim_excerpt: string | null; citation_kind: 'verified' | 'ghost' | 'unresolved'; blocked: boolean;
}
interface Props {
  citations: Citation[];
  ghostCitationRate: number | null;
  nValid: number;
}

// EXD-01 来源溯源表：answer_ref 入口 + ghost 单列（不进 n_valid）
export function CitationSourceTable({ citations, ghostCitationRate, nValid }: Props) {
  return (
    <section className="space-y-3" data-testid="citation-source-table">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink dark:text-slate-100">引用来源（逐条可溯源）</h2>
        <span className="text-xs text-muted">有效回答 {nValid} 条 · 来源不明 {ghostCitationRate !== null ? (ghostCitationRate * 100).toFixed(0) : '—'}%（单列）</span>
      </div>
      <div className="overflow-x-auto rounded-tight border border-slate-200 dark:border-slate-700">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800 text-muted">
            <tr>
              <th className="text-left p-2 font-medium">来源</th>
              <th className="text-left p-2 font-medium">状态</th>
              <th className="text-left p-2 font-medium">原文</th>
              <th className="text-left p-2 font-medium">原始答案</th>
            </tr>
          </thead>
          <tbody>
            {citations.map((c) => (
              <tr key={c.id} className="border-t border-slate-100 dark:border-slate-700">
                <td className="p-2 text-slate-700 dark:text-slate-200">{c.domain}</td>
                <td className="p-2">
                  <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-tight text-[10px] ${
                    c.citation_kind === 'verified' ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                      : c.citation_kind === 'ghost' ? 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                        : 'bg-slate-100 text-slate-600'}`}>
                    {c.citation_kind === 'ghost' && <ShieldAlert className="w-3 h-3" />}
                    {c.citation_kind === 'verified' ? '可溯源' : c.citation_kind === 'ghost' ? '来源不明' : '待定'}
                  </span>
                </td>
                <td className="p-2 text-slate-500 max-w-[160px] truncate">{c.verbatim_excerpt ?? '—'}</td>
                <td className="p-2">
                  {c.blocked || !c.answer_ref ? (
                    <span className="text-red-600 text-[10px]" title={NO_SOURCE_BLOCK}>已阻断</span>
                  ) : (
                    <a href={`/api/v1/attribution/answers/${c.answer_ref}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline cursor-pointer">
                      查看 <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </td>
              </tr>
            ))}
            {citations.length === 0 && (
              <tr><td colSpan={4} className="p-4 text-center text-muted">暂无来源记录</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
