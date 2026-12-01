import { SearchCheck } from 'lucide-react';

interface Props { onCheck: (url: string) => void; headline: string; subline: string; trustLine: string; cta: string }

// EZ-01 体检首页：一句话价值 + 免费体检输入，无术语、无导航
export function MinimalLanding({ onCheck, headline, subline, trustLine, cta }: Props) {
  return (
    <section className="flex flex-col items-center gap-5 py-8 px-4 text-center" data-testid="minimal-landing">
      <SearchCheck className="w-10 h-10 text-primary" aria-hidden="true" />
      <h1 className="text-2xl font-semibold text-ink dark:text-slate-100">{headline}</h1>
      <p className="text-sm text-muted dark:text-slate-400">{subline}</p>
      <form
        onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); onCheck(String(data.get('url') ?? '')); }}
        className="w-full max-w-sm flex flex-col gap-3"
      >
        <input name="url" type="url" placeholder="粘贴你的网址" required
          className="rounded-card border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm p-3 text-ink dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary" />
        <button type="submit" className="cursor-pointer rounded-card bg-cta text-white font-medium py-3 transition-all duration-200 hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-cta focus:ring-offset-2">{cta}</button>
      </form>
      <p className="text-xs text-muted max-w-sm leading-relaxed">{trustLine}</p>
    </section>
  );
}
