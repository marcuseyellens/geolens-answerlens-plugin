import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { PopupApp } from './PopupApp.js';
import { SidePanelApp } from './SidePanelApp.js';
import { OptionsApp } from './OptionsApp.js';
import '../styles.css';

function Preview() {
  const [view, setView] = useState<'popup' | 'panel' | 'options'>('popup');
  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900">
      <div className="max-w-3xl mx-auto">
        <nav className="flex gap-2 p-3 sticky top-0 bg-slate-100 dark:bg-slate-900 z-10">
          {(['popup', 'panel', 'options'] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} className={`cursor-pointer rounded-tight px-3 py-1.5 text-xs ${view === v ? 'bg-primary text-white' : 'bg-white dark:bg-slate-800 text-muted'}`}>
              {v === 'popup' ? '一眼层' : v === 'panel' ? '工作台' : '设置'}
            </button>
          ))}
          <span className="ml-auto text-[11px] text-muted self-center">AnswerLens Extension v2.0 · 本地预览</span>
        </nav>
        <div className="bg-white dark:bg-darkbg rounded-card shadow-sm m-3 overflow-hidden">
          {view === 'popup' && <PopupApp embedded />}
          {view === 'panel' && <SidePanelApp />}
          {view === 'options' && <OptionsApp />}
        </div>
      </div>
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><Preview /></React.StrictMode>);
