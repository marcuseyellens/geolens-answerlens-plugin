import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { getSettings, saveSettings } from './shared/api.js';
import { FLAG_NAMES } from './shared/constants.js';
import type { Settings, FlagName } from './shared/types.js';
import './styles.css';

function Options() {
  const [settings, setSettings] = useState<Settings>(getSettings());
  const [saved, setSaved] = useState(false);
  return (
    <main className="max-w-xl mx-auto p-6 space-y-6 font-sans text-ink dark:text-slate-100">
      <h1 className="text-lg font-semibold">GeoLens AnswerLens 设置</h1>
      <section className="space-y-2">
        <label className="block text-xs text-muted" htmlFor="api">后端地址</label>
        <input id="api" value={settings.apiBase} onChange={(e) => setSettings({ ...settings, apiBase: e.target.value })}
          className="w-full rounded-tight border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
        <label className="block text-xs text-muted" htmlFor="brand">品牌 ID</label>
        <input id="brand" type="number" value={settings.brandId} onChange={(e) => setSettings({ ...settings, brandId: Number(e.target.value) })}
          className="w-full rounded-tight border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
      </section>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">功能开关（七个正交 flag）</h2>
        {FLAG_NAMES.map((f) => (
          <label key={f} className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={settings.flags[f as FlagName]}
              onChange={(e) => setSettings({ ...settings, flags: { ...settings.flags, [f]: e.target.checked } })}
              className="cursor-pointer" />
            <span className="font-mono text-slate-700 dark:text-slate-200">{f}</span>
          </label>
        ))}
      </section>
      <button onClick={() => { saveSettings(settings); setSaved(true); }} className="cursor-pointer rounded-tight bg-primary text-white text-sm px-4 py-2 hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-primary">保存</button>
      {saved && <p className="text-xs text-green-600">已保存</p>}
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><Options /></React.StrictMode>);
