import { X, ExternalLink } from 'lucide-react';
import { NO_SOURCE_BLOCK } from '../shared/constants.js';

interface Props {
  open: boolean;
  subject: string;
  text: string;
  effectiveNote: string;
  answerRef: string | null;
  answerUrl?: string;
  onClose: () => void;
}

// LY-1 为什么抽屉（DC-M-6）：服务端白话 + 有效次数定义 + answer_ref 入口；无来源阻断
export function WhyDrawer({ open, subject, text, effectiveNote, answerRef, answerUrl, onClose }: Props) {
  if (!open) return null;
  return (
    <div className="mt-3 rounded-card border border-primary/30 bg-blue-50/60 dark:bg-slate-800 p-4" role="dialog" aria-label="为什么这么说">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-ink dark:text-slate-100">为什么这么说</h3>
        <button onClick={onClose} className="cursor-pointer rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-primary" aria-label="收起">
          <X className="w-4 h-4 text-muted" />
        </button>
      </div>
      {!answerRef ? (
        <p className="text-sm text-red-600 dark:text-red-400" data-testid="no-source-block">{NO_SOURCE_BLOCK}</p>
      ) : (
        <>
          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{text}</p>
          <p className="mt-2 text-xs text-muted dark:text-slate-400">{effectiveNote}</p>
          {answerUrl && (
            <a href={answerUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-primary hover:underline cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary">
              看原始 AI 回答 <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </>
      )}
    </div>
  );
}
