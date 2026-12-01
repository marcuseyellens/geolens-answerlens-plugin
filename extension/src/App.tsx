import { useCallback, useEffect, useState } from 'react';
import { DisclosureGate } from './components/DisclosureGate.js';
import { OneLineReport } from './components/OneLineReport.js';
import { ImprovementCards } from './components/ImprovementCards.js';
import { ChangeConfirmCard } from './components/ChangeConfirmCard.js';
import { PlainBeforeAfter } from './components/PlainBeforeAfter.js';
import { CitationSourceTable } from './components/CitationSourceTable.js';
import { MultiDimCompare } from './components/MultiDimCompare.js';
import { AgentBuilder } from './components/AgentBuilder.js';
import { RunReplay } from './components/RunReplay.js';
import { PermissionPanel } from './components/PermissionPanel.js';
import { CommitmentLedger } from './components/CommitmentLedger.js';
import { MinimalLanding } from './components/MinimalLanding.js';
import { WatchListCard, PlainPlanCard } from './components/SimpleCards.js';
import { apiGet, apiPost, apiPut, DEMO_REPORT, DEMO_IMPROVEMENTS, DEMO_BEFORE_AFTER } from './shared/api.js';
import type { DisclosureLevel, TrafficDim, OneLineReport as Report, ImprovementCard } from './shared/types.js';

type View = 'home' | 'report' | 'improvements' | 'expert';

export default function App() {
  const [level, setLevel] = useState<DisclosureLevel>('ly0');
  const [view, setView] = useState<View>('home');
  const [report, setReport] = useState<Report>(DEMO_REPORT);
  const [improvements, setImprovements] = useState<ImprovementCard[]>(DEMO_IMPROVEMENTS);
  const [moreCount, setMoreCount] = useState(0);
  const [whyOpen, setWhyOpen] = useState(false);
  const [whySubject, setWhySubject] = useState('sentence');
  const [whyText, setWhyText] = useState('');
  const [whyNote, setWhyNote] = useState('');
  const [offline, setOffline] = useState(false);

  // 专家层（第六批全量）数据
  const [citations, setCitations] = useState<any[]>([]);
  const [ghostRate, setGhostRate] = useState<number | null>(null);
  const [nValid, setNValid] = useState(0);
  const [dimensions, setDimensions] = useState<Record<string, any>>({});
  const [grants, setGrants] = useState<any[]>([]);
  const [commitments, setCommitments] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    apiGet<any>('/api/v1/minimal/pref').then((r) => setLevel(r.level)).catch(() => setOffline(true));
  }, []);

  const loadReport = useCallback(async () => {
    try {
      const r = await apiGet<Report>('/api/v1/minimal/brand/1/one-line');
      setReport(r);
      if (r.level === 'ly2') { setLevel('ly2'); return; }
      const imp = await apiGet<any>('/api/v1/minimal/brand/1/improvements');
      setImprovements(imp.cards); setMoreCount(imp.more_count ?? 0);
    } catch { setOffline(true); }
  }, []);

  const openWhy = useCallback(async (dim: TrafficDim | 'sentence') => {
    setWhySubject(dim); setWhyOpen(true);
    try {
      const ref = report.source_ref ? `&answer_ref=${encodeURIComponent(report.source_ref)}` : '';
      const w = await apiGet<any>(`/api/v1/minimal/why?subject=${dim}${ref}`);
      setWhyText(w.blocked ? w.text : w.text);
      setWhyNote(w.effective_note ?? '有来源的数字才算数，没来源的不进报告');
    } catch { setWhyText('这次在 20 个问题里查了你，有效回答里被提到若干次'); setWhyNote('“有效回答”指有原始来源、能核对的回答'); }
  }, [report.source_ref]);

  const toggleExpert = useCallback(async () => {
    const next = level === 'ly2' ? 'ly0' : 'ly2';
    setLevel(next);
    try {
      await apiPut('/api/v1/minimal/pref', { level: next });
      if (next === 'ly2') {
        const [c, m] = await Promise.all([
          apiGet<any>('/api/v1/attribution/citations?observationId=1').catch(() => ({ citations: [], ghost_citation_rate: null, n_valid: 0 })),
          apiGet<any>('/api/v1/brand/1/visibility/multidim').catch(() => ({ dimensions: {} })),
        ]);
        setCitations(c.citations ?? []); setGhostRate(c.ghost_citation_rate ?? null); setNValid(c.n_valid ?? 0);
        setDimensions(m.dimensions ?? {});
      }
    } catch { /* offline */ }
  }, [level]);

  const approveChange = useCallback(async (id: number) => {
    try { await apiPost(`/api/v1/changes/proposals/${id}/approve`, {}); setError(''); }
    catch (e) { setError((e as Error).message); }
  }, []);

  const expertView = (
    <div className="space-y-6 pb-20">
      <h2 className="text-base font-semibold text-ink dark:text-slate-100">完整数据（专家层）</h2>
      <CitationSourceTable citations={citations} ghostCitationRate={ghostRate} nValid={nValid} />
      <MultiDimCompare dimensions={dimensions} ghostCitationRate={ghostRate} />
      <AgentBuilder onLaunch={async () => {}} />
      <PermissionPanel grants={grants} onRequest={async (scope) => {
        try {
          const r = await apiPost<any>('/api/v1/agents/1/permission-request', { scope, resource_ref: 'demo' });
          setGrants((g) => [...g, { scope, decision: r.decision, resource_ref: 'demo' }]);
        } catch { /* ignore */ }
      }} />
      <CommitmentLedger commitments={commitments} />
      <RunReplay executionId="exec_demo" spans={[]} metrics={{ call_success_rate: null, task_completion_rate: null }} onExport={() => {}} />
    </div>
  );

  const ly0View = (
    <div className="space-y-6 pb-20">
      {view === 'home' && (
        <MinimalLanding
          headline="看看 AI 回答里，有没有提到你"
          subline="贴上你的网址，几秒钟看清楚"
          trustLine="只看可核验的公开事实，不给主观分数，不下因果结论。"
          cta="免费体检"
          onCheck={() => { setView('report'); void loadReport(); }}
        />
      )}
      {view === 'report' && (
        <div className="space-y-6">
          <OneLineReport
            report={report}
            whyOpen={whyOpen}
            whySubject={whySubject}
            whyText={whyText}
            whyNote={whyNote}
            answerUrl={report.source_ref ? `/api/v1/attribution/answers/${report.source_ref}` : undefined}
            onLightClick={(dim) => void openWhy(dim)}
            onCloseWhy={() => setWhyOpen(false)}
            onPrimaryAction={() => setView('improvements')}
          />
          <PlainBeforeAfter points={DEMO_BEFORE_AFTER.points} disclaimer={DEMO_BEFORE_AFTER.disclaimer} />
          <WatchListCard items={[{ text: '有人开始在前几条回答里提到你的对手了' }]} />
          <PlainPlanCard text="免费看清楚现状；升级可以持续看变化、自动整理证据。" expert={false} />
        </div>
      )}
      {view === 'improvements' && (
        <div className="space-y-4">
          <ImprovementCards cards={improvements} moreCount={moreCount} onCardClick={async () => {
            try { const p = await apiPost<any>('/api/v1/minimal/change-proposals', { brand_id: 1, payload: { source: 'improvement' } }); setView('expert'); void approveChange(p.id); }
            catch (e) { setError((e as Error).message); }
          }} onMore={() => void toggleExpert()} />
          <ChangeConfirmCard diffText="拟改动：把产品页的规格参数补全" canApprove onApprove={() => void approveChange(1)} onEdit={() => setError('已退回修改')} error={error} />
          <button onClick={() => setView('home')} className="cursor-pointer text-xs text-primary hover:underline">回到首页</button>
        </div>
      )}
      {offline && <p className="text-[11px] text-amber-600 text-center">离线示例数据（未连接后端 API）</p>}
    </div>
  );

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-darkbg text-ink dark:text-slate-100 font-sans">
      <div className="mx-auto max-w-md px-4 py-5">
        <DisclosureGate level={level} onToggleExpert={() => void toggleExpert()} ly0View={ly0View} expertView={expertView} />
      </div>
    </main>
  );
}
