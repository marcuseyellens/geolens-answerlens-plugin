import { ShieldCheck, Pencil, Check } from 'lucide-react';
import { APPROVAL_REQUIRED_7 } from '../shared/constants.js';

interface Props {
  diffText: string;
  canApprove: boolean;
  onApprove: () => void;
  onEdit: () => void;
  error?: string;
}

// EZ-04 改法确认卡（复用第六批状态机：草案 + 人批准，无自动发布）
export function ChangeConfirmCard({ diffText, canApprove, onApprove, onEdit, error }: Props) {
  return (
    <section className="space-y-3 rounded-card border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4" data-testid="change-confirm-card">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-5 h-5 text-primary" />
        <h2 className="text-sm font-semibold text-ink dark:text-slate-100">AI 帮你拟好了改动，你同意才生效</h2>
      </div>
      <pre className="whitespace-pre-wrap text-xs bg-slate-50 dark:bg-slate-900 rounded-tight p-3 text-slate-700 dark:text-slate-300">{diffText}</pre>
      <p className="text-xs text-muted dark:text-slate-400">我们不会背着你在你的站点上乱改。</p>
      {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onApprove}
          disabled={!canApprove}
          className="cursor-pointer inline-flex items-center gap-1 rounded-tight bg-primary text-white text-xs font-medium px-3 py-2 transition-all duration-200 hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <Check className="w-3 h-3" /> 同意并应用
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="cursor-pointer inline-flex items-center gap-1 rounded-tight border border-slate-300 dark:border-slate-600 text-xs px-3 py-2 text-slate-700 dark:text-slate-200 transition-all duration-200 hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <Pencil className="w-3 h-3" /> 我再改改
        </button>
      </div>
      <p className="text-[11px] text-slate-400">{APPROVAL_REQUIRED_7}</p>
    </section>
  );
}
