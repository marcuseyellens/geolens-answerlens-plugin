import { TrendingUp, CreditCard } from 'lucide-react';

// EZ-05 变化卡：白话变化描述，不暴露监测任务配置
export function WatchListCard({ items }: { items: Array<{ text: string }> }) {
  return (
    <section className="rounded-card border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-2" data-testid="watch-list-card">
      <div className="flex items-center gap-2"><TrendingUp className="w-5 h-5 text-primary" /><h2 className="text-sm font-semibold text-ink dark:text-slate-100">我该担心什么</h2></div>
      <ul className="space-y-1">
        {items.map((it, i) => <li key={i} className="text-xs text-slate-700 dark:text-slate-200 list-disc list-inside">{it.text}</li>)}
      </ul>
    </section>
  );
}

// EZ-06 免费付费一句话：白话价值，详细套餐只在 ly2
export function PlainPlanCard({ text, expert }: { text: string; expert: boolean }) {
  return (
    <section className="rounded-card border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-2" data-testid="plain-plan-card">
      <div className="flex items-center gap-2"><CreditCard className="w-5 h-5 text-primary" /><h2 className="text-sm font-semibold text-ink dark:text-slate-100">免费与付费</h2></div>
      <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{text}</p>
      {expert && <p className="text-[11px] text-muted">详细套餐与配额在完整数据里查看。</p>}
    </section>
  );
}
