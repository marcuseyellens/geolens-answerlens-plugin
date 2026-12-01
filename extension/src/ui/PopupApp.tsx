import { useEffect, useState } from 'react';
import { MSG } from '../domain/messages.js';
import { TRI_STATE_NOTE, UNKNOWN_NOTE } from '../domain/constants.js';
import { sendPreview } from './client.js';
import type { DisclosureLevel } from '../domain/enums.js';

// LY-0 一眼层：三盏灯 + 一句话 + 一个按钮，零术语（EXB-19 / INV-X-11）
export function PopupApp({ embedded = false }: { embedded?: boolean }) {
  const [level, setLevel] = useState<DisclosureLevel>('ly0');

  useEffect(() => {
    void sendPreview<DisclosureLevel>(MSG.GET_STATUS, undefined, 'ly0').then((l) => setLevel(l || 'ly0'));
  }, []);

  const openSidePanel = () => {
    if (typeof chrome !== 'undefined' && chrome.sidePanel?.open) {
      void chrome.sidePanel.open({ windowId: -1 }).catch(() => {});
    }
  };

  return (
    <main className={embedded ? 'p-3 space-y-3' : 'p-4 space-y-3 w-[360px]'} data-testid="popup-ly0">
      <h1 className="text-sm font-semibold text-ink dark:text-slate-100">这一页在 AI 回答里表现怎样</h1>
      <div className="flex gap-2" aria-label="三盏灯">
        <div className="flex-1 rounded-tight bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-2 text-center">
          <div className="w-3 h-3 rounded-full bg-good mx-auto" />
          <span className="text-[11px] text-slate-600 dark:text-slate-300">被提到</span>
        </div>
        <div className="flex-1 rounded-tight bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-2 text-center">
          <div className="w-3 h-3 rounded-full bg-warn mx-auto" />
          <span className="text-[11px] text-slate-600 dark:text-slate-300">被推荐</span>
        </div>
        <div className="flex-1 rounded-tight bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2 text-center">
          <div className="w-3 h-3 rounded-full bg-unknown mx-auto" />
          <span className="text-[11px] text-slate-600 dark:text-slate-300">还没测到</span>
        </div>
      </div>
      <p className="text-xs text-muted dark:text-slate-400">{TRI_STATE_NOTE}。{UNKNOWN_NOTE}。</p>
      <button onClick={openSidePanel} className="cursor-pointer w-full rounded-card bg-cta text-white font-medium py-2.5 text-sm hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-cta">
        打开详细面板
      </button>
      {level !== 'ly0' && <p className="text-[10px] text-muted">当前披露层级：{level}</p>}
    </main>
  );
}
