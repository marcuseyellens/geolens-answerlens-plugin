import { useState } from 'react';
import { ApprovalInbox } from './components/ApprovalInbox.js';
import { TRI_STATE_NOTE, NON_CAUSAL_NOTE, PRIVACY_NOTE } from '../domain/constants.js';

type Tab = 'observe' | 'approvals' | 'finance' | 'ads' | 'agent';

// Side Panel 主工作台（EXB-01/19）：观察 / 审批 / 财务 / 广告 / Agent
export function SidePanelApp() {
  const [tab, setTab] = useState<Tab>('observe');
  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'observe', label: '就地观察' },
    { id: 'approvals', label: '待批准' },
    { id: 'finance', label: '财务' },
    { id: 'ads', label: '广告' },
    { id: 'agent', label: 'Agent' },
  ];
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-darkbg text-ink dark:text-slate-100 font-sans" data-testid="side-panel">
      <nav className="flex gap-1 p-2 border-b border-slate-200 dark:border-slate-700 overflow-x-auto">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`cursor-pointer shrink-0 rounded-tight px-2 py-1.5 text-xs ${tab === t.id ? 'bg-primary text-white' : 'bg-white dark:bg-slate-800 text-muted'}`}>{t.label}</button>
        ))}
      </nav>
      <div className="p-4 space-y-4 max-w-md mx-auto">
        {tab === 'observe' && (
          <section className="space-y-2">
            <h1 className="text-sm font-semibold">这一页看到了什么</h1>
            <p className="text-xs text-muted">{TRI_STATE_NOTE}。{NON_CAUSAL_NOTE}。</p>
            <p className="text-[11px] text-muted">{PRIVACY_NOTE}</p>
          </section>
        )}
        {tab === 'approvals' && <ApprovalInbox embedded />}
        {tab === 'finance' && (
          <section className="space-y-2">
            <h1 className="text-sm font-semibold">财务数字核对</h1>
            <p className="text-xs text-muted">只是给你一个能导入的文件，不会替你记账。财务健康与 AI 可见性分开看。</p>
          </section>
        )}
        {tab === 'ads' && (
          <section className="space-y-2">
            <h1 className="text-sm font-semibold">广告草案</h1>
            <p className="text-xs text-muted">批准了也是先暂停，由你自己启用。没有自动投放。</p>
          </section>
        )}
        {tab === 'agent' && (
          <section className="space-y-2">
            <h1 className="text-sm font-semibold">Agent 管理</h1>
            <p className="text-xs text-muted">网页里的指令不会自动执行，都会先请你确认。发/删这类动作永远禁止。</p>
          </section>
        )}
      </div>
    </main>
  );
}
