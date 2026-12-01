import { ArrowRight } from 'lucide-react';
import { TrafficLightTrio } from './TrafficLightTrio.js';
import { WhyDrawer } from './WhyDrawer.js';
import type { OneLineReport as Report, TrafficDim } from '../shared/types.js';

interface Props {
  report: Report;
  whyOpen: boolean;
  whySubject: string;
  whyText: string;
  whyNote: string;
  answerUrl?: string;
  onLightClick: (dim: TrafficDim) => void;
  onCloseWhy: () => void;
  onPrimaryAction: () => void;
}

// EZ-02 一句话报告 + 三盏灯（LY-0 核心页）
export function OneLineReport({ report, whyOpen, whySubject, whyText, whyNote, answerUrl, onLightClick, onCloseWhy, onPrimaryAction }: Props) {
  return (
    <section className="space-y-4" data-testid="one-line-report">
      <h1 className="text-xl font-semibold text-ink dark:text-slate-100 leading-snug">{report.sentence}</h1>
      <TrafficLightTrio lights={report.lights} onLightClick={onLightClick} />
      <button
        type="button"
        onClick={onPrimaryAction}
        className="cursor-pointer w-full rounded-card bg-cta text-white font-medium py-3 px-4 text-sm inline-flex items-center justify-center gap-2 transition-all duration-200 hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-cta focus:ring-offset-2"
      >
        帮我改善最要紧的这一项 <ArrowRight className="w-4 h-4" />
      </button>
      <WhyDrawer
        open={whyOpen}
        subject={whySubject}
        text={whyText}
        effectiveNote={whyNote}
        answerRef={report.source_ref}
        answerUrl={answerUrl}
        onClose={onCloseWhy}
      />
    </section>
  );
}
