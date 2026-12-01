import { useEffect, useState } from 'react';
import { MSG } from '../../domain/messages.js';
import { APPROVAL_REQUIRED, IRREVERSIBLE_OFF, AD_PAUSED_ONLY } from '../../domain/constants.js';
import { sendPreview } from '../client.js';
import type { ApprovalRecord } from '../../domain/types.js';

const DEMO: ApprovalRecord[] = [
  { id: 'apr-demo-1', actionTier: 'draft', actionType: 'create_ad', status: 'pending', proposedBy: 'agent', expiresAt: Date.now() + 7 * 86400000, triggerContext: 'AI 回答里的竞品广告', campaignState: 'draft', schemaVersion: 1, flagScope: 'aeo_extension_20261129', workspaceId: 'default' },
];

// 审批收件箱（EXB-17）：三级分级 + 人批准门禁；irreversible 默认不列出
export function ApprovalInbox({ embedded = false }: { embedded?: boolean }) {
  const [records, setRecords] = useState<ApprovalRecord[]>(DEMO);
  const [error, setError] = useState('');
  const [actor, setActor] = useState<'human' | 'agent'>('human');

  const load = () => void sendPreview<ApprovalRecord[]>(MSG.GET_APPROVALS, { actionTier: 'draft' }, DEMO)
    .then((r) => setRecords(Array.isArray(r) ? r : DEMO));
  useEffect(load, []);

  const decide = async (id: string, target: string) => {
    const res = await sendPreview<{ ok: boolean; reason?: string }>(MSG.DECIDE_APPROVAL, { approvalId: id, target, actorKind: actor }, { ok: true });
    if (!res.ok) setError(res.reason ?? '未获批准'); else { setError(''); load(); }
  };

  return (
    <section className={embedded ? 'space-y-2' : 'space-y-3 rounded-card border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4'} data-testid="approval-inbox">
      <h2 className="text-sm font-semibold text-ink dark:text-slate-100">等你批准的事</h2>
      <p className="text-[11px] text-muted">{APPROVAL_REQUIRED}。{AD_PAUSED_ONLY}。</p>
      <label className="inline-flex items-center gap-1 text-[11px] text-muted cursor-pointer">
        <input type="checkbox" checked={actor === 'human'} onChange={(e) => setActor(e.target.checked ? 'human' : 'agent')} className="cursor-pointer" />
        我以人类身份批准
      </label>
      <ul className="space-y-1">
        {records.filter((r) => r.actionTier !== 'irreversible').map((r) => (
          <li key={r.id} className="flex items-center gap-2 rounded-tight border border-slate-200 dark:border-slate-700 p-2 text-xs">
            <span className="flex-1 text-slate-700 dark:text-slate-200">{r.actionType} · {r.status}</span>
            <button onClick={() => void decide(r.id, 'approved')} className="cursor-pointer rounded-tight bg-primary text-white px-2 py-1 hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-primary">批准</button>
            <button onClick={() => void decide(r.id, 'rejected')} className="cursor-pointer rounded-tight border border-slate-300 dark:border-slate-600 px-2 py-1 hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-primary">拒绝</button>
          </li>
        ))}
        {records.length === 0 && <li className="text-xs text-muted">暂时没有待批准的事</li>}
      </ul>
      {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
      <p className="text-[11px] text-slate-400">{IRREVERSIBLE_OFF}</p>
    </section>
  );
}
