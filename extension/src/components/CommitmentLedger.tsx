import { BookOpenCheck } from 'lucide-react';

interface Commitment { id: number; commitment_text: string; status: string; settled_at: string | null; owner: string | null; due_at: string | null }
interface Props { commitments: Commitment[] }

// EXD-09 承诺账本：只读，无编辑/删除入口（read-only by design）
export function CommitmentLedger({ commitments }: Props) {
  return (
    <section className="space-y-3" data-testid="commitment-ledger">
      <div className="flex items-center gap-2">
        <BookOpenCheck className="w-5 h-5 text-primary" />
        <h2 className="text-sm font-semibold text-ink dark:text-slate-100">答应过的事（只读追踪）</h2>
      </div>
      <ul className="space-y-1">
        {commitments.map((c) => (
          <li key={c.id} className="flex items-center gap-2 rounded-tight border border-slate-200 dark:border-slate-700 p-2 text-xs">
            <span className={`w-2 h-2 rounded-full ${c.status === 'settled' ? 'bg-green-500' : 'bg-amber-500'}`} />
            <span className="flex-1 text-slate-700 dark:text-slate-200">{c.commitment_text}</span>
            <span className="text-[10px] text-muted">{c.status === 'settled' ? '已兑现' : c.status === 'in_progress' ? '进行中' : '已记录'}</span>
          </li>
        ))}
        {commitments.length === 0 && <li className="text-xs text-muted p-2">暂无记录</li>}
      </ul>
      <p className="text-[11px] text-muted">这里只做记录和追踪，不代你发消息、不代你删数据。</p>
    </section>
  );
}
