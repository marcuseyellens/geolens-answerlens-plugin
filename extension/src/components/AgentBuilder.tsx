import { useState } from 'react';
import { Check, Pencil, Rocket } from 'lucide-react';

type Step = 0 | 1 | 2 | 3;
const STEPS = ['描述', '构建', '逐条批准', '上线'];

interface Instruction { seq: number; text: string; approved: boolean; editedByHuman: boolean }

// EXD-07 AgentBuilder 四步：described→built→reviewing→approved→live，never made up
export function AgentBuilder({ onBuild, onLaunch }: {
  onBuild?: (desc: string) => Instruction[];
  onLaunch?: () => Promise<void>;
}) {
  const [step, setStep] = useState<Step>(0);
  const [desc, setDesc] = useState('');
  const [instructions, setInstructions] = useState<Instruction[]>([]);
  const [error, setError] = useState('');

  const allApproved = instructions.length > 0 && instructions.every((i) => i.approved);

  const handleBuild = () => {
    const built = onBuild?.(desc) ?? [
      { seq: 1, text: '检查品牌事实与页面一致性', approved: false, editedByHuman: false },
      { seq: 2, text: '整理可引用的公开证据', approved: false, editedByHuman: false },
    ];
    setInstructions(built);
    setStep(1);
  };

  return (
    <section className="space-y-4" data-testid="agent-builder">
      <div className="flex gap-1">
        {STEPS.map((s, i) => (
          <div key={s} className={`flex-1 text-center text-[10px] py-1.5 rounded-tight ${i <= step ? 'bg-primary text-white' : 'bg-slate-100 dark:bg-slate-800 text-muted'}`}>{s}</div>
        ))}
      </div>

      {step === 0 && (
        <div className="space-y-2">
          <label className="text-xs text-muted" htmlFor="agent-desc">用一句话描述这个 agent 要做什么</label>
          <textarea id="agent-desc" value={desc} onChange={(e) => setDesc(e.target.value)} rows={3}
            className="w-full rounded-tight border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm p-2 text-ink dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary" />
          <button onClick={handleBuild} disabled={!desc.trim()} className="cursor-pointer rounded-tight bg-primary text-white text-xs px-3 py-2 disabled:opacity-40 hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-primary">构建</button>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-2">
          <p className="text-xs text-muted">逐条列出生成的指令（只引用已知页面/文档，never made up）</p>
          {instructions.map((ins) => (
            <div key={ins.seq} className="flex items-center gap-2 rounded-tight border border-slate-200 dark:border-slate-700 p-2 text-xs">
              <span className="font-mono text-muted">{ins.seq}</span>
              <span className="flex-1 text-slate-700 dark:text-slate-200">{ins.text}</span>
              {ins.editedByHuman && <Pencil className="w-3 h-3 text-amber-500" />}
            </div>
          ))}
          {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
          <button onClick={() => setStep(2)} className="cursor-pointer rounded-tight bg-primary text-white text-xs px-3 py-2 hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-primary">进入逐条批准</button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-2">
          <p className="text-xs text-muted">每条指令都要你点头，改过的需重新批准</p>
          {instructions.map((ins) => (
            <div key={ins.seq} className="flex items-center gap-2 rounded-tight border border-slate-200 dark:border-slate-700 p-2 text-xs">
              <span className="flex-1 text-slate-700 dark:text-slate-200">{ins.text}</span>
              <button
                onClick={() => setInstructions((prev) => prev.map((x) => x.seq === ins.seq ? { ...x, approved: !x.approved } : x))}
                className={`cursor-pointer inline-flex items-center gap-1 rounded-tight px-2 py-1 ${ins.approved ? 'bg-green-50 text-green-700 dark:bg-green-900/30' : 'border border-slate-300 text-muted'}`}
              >
                <Check className="w-3 h-3" /> {ins.approved ? '已批准' : '批准'}
              </button>
            </div>
          ))}
          <button onClick={() => setStep(3)} disabled={!allApproved} className="cursor-pointer inline-flex items-center gap-1 rounded-tight bg-primary text-white text-xs px-3 py-2 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-primary">进入上线</button>
          {!allApproved && <p className="text-[11px] text-amber-600">未逐条批准前不能上线</p>}
        </div>
      )}

      {step === 3 && (
        <div className="space-y-2">
          <p className="text-sm text-ink dark:text-slate-100">全部指令已批准，可以上线。上线后每次执行仍需逐次授权。</p>
          <button onClick={async () => { await onLaunch?.(); }} className="cursor-pointer inline-flex items-center gap-1 rounded-tight bg-cta text-white text-xs px-3 py-2 hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-cta"><Rocket className="w-3 h-3" /> 上线</button>
        </div>
      )}
    </section>
  );
}
