import { useState } from 'react';
import { MSG } from '../domain/messages.js';
import { BYOK_PROVIDERS, type ALXSettings } from '../domain/types.js';
import { PRIVACY_NOTE } from '../domain/constants.js';
import { encryptKey } from '../domain/byok.js';
import { sendPreview } from './client.js';

// Options（EXB-03/04/19）：品牌档案单一数据源 + BYOK 本地加密 + 披露层级 + 隐私
export function OptionsApp() {
  const [settings, setSettings] = useState<ALXSettings>({
    schemaVersion: 1, disclosureLevel: 'ly0',
    brandProfile: { name: '', domain: '', aliases: [], valueProps: [] },
    byokKeys: {}, privacy: { captureOnClickOnly: true, retentionDays: 30 },
    approvalPolicy: { ttlDays: 90, irreversibleRequiresExtraAuth: true },
    flags: { extensionEnabled: true, p1Enabled: false, p2Enabled: false },
  });
  const [provider, setProvider] = useState('openai');
  const [plainKey, setPlainKey] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [msg, setMsg] = useState('');

  const saveBrand = async () => {
    await sendPreview(MSG.BRAND_PROFILE, settings.brandProfile, undefined);
    setMsg('品牌档案已保存（一处维护，三特色共用）');
  };

  const saveKey = async () => {
    if (!plainKey || !passphrase) { setMsg('请填写 key 与本地口令'); return; }
    // 明文只在内存中短暂存在，加密后立即清空输入
    const cipher = await encryptKey(plainKey, passphrase);
    setPlainKey('');
    await sendPreview(MSG.SET_BYOK_KEY, { provider, cipher }, undefined);
    setSettings((s) => ({ ...s, byokKeys: { ...s.byokKeys, [provider]: cipher } }));
    setMsg('密钥已用本地口令加密存储；明文未上传');
  };

  const clearAll = () => {
    void chrome?.storage?.local?.clear?.();
    setMsg('已清除本地数据');
  };

  return (
    <main className="max-w-xl mx-auto p-6 space-y-6 font-sans text-ink dark:text-slate-100">
      <h1 className="text-lg font-semibold">AnswerLens 设置</h1>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">品牌档案（单一数据源）</h2>
        <input aria-label="品牌名" placeholder="品牌名" value={settings.brandProfile.name} onChange={(e) => setSettings({ ...settings, brandProfile: { ...settings.brandProfile, name: e.target.value } })} className="w-full rounded-tight border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 p-2 text-sm" />
        <input aria-label="域名" placeholder="域名" value={settings.brandProfile.domain} onChange={(e) => setSettings({ ...settings, brandProfile: { ...settings.brandProfile, domain: e.target.value } })} className="w-full rounded-tight border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 p-2 text-sm" />
        <button onClick={() => void saveBrand()} className="cursor-pointer rounded-tight bg-primary text-white text-xs px-3 py-2 hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-primary">保存品牌档案</button>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">自带密钥（BYOK）</h2>
        <select aria-label="模型商" value={provider} onChange={(e) => setProvider(e.target.value)} className="rounded-tight border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 p-2 text-sm">
          {BYOK_PROVIDERS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <input aria-label="密钥" type="password" placeholder="密钥（只在本机加密）" value={plainKey} onChange={(e) => setPlainKey(e.target.value)} className="w-full rounded-tight border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 p-2 text-sm" />
        <input aria-label="本地口令" type="password" placeholder="本地口令（用来加密）" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} className="w-full rounded-tight border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 p-2 text-sm" />
        <button onClick={() => void saveKey()} className="cursor-pointer rounded-tight bg-cta text-white text-xs px-3 py-2 hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-cta">加密并保存</button>
        <p className="text-[11px] text-muted">{PRIVACY_NOTE}</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">披露层级</h2>
        <div className="flex gap-2">
          {(['ly0', 'ly1', 'ly2'] as const).map((l) => (
            <button key={l} onClick={() => { setSettings({ ...settings, disclosureLevel: l }); void sendPreview(MSG.DISCLOSURE, { level: l }, undefined); }} className={`cursor-pointer rounded-tight px-3 py-1.5 text-xs ${settings.disclosureLevel === l ? 'bg-primary text-white' : 'border border-slate-300 dark:border-slate-600'}`}>{l}</button>
          ))}
        </div>
        <p className="text-[11px] text-muted">默认一眼层；专业术语只在最里层出现。</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">隐私与数据</h2>
        <button onClick={clearAll} className="cursor-pointer rounded-tight border border-red-300 text-red-600 text-xs px-3 py-2 hover:bg-red-50 dark:hover:bg-red-900/20 focus:outline-none focus:ring-2 focus:ring-red-400">清除所有本地数据</button>
      </section>
      {msg && <p className="text-xs text-green-600" role="status">{msg}</p>}
    </main>
  );
}
