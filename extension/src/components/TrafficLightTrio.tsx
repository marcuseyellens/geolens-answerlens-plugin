import { CircleDot, CircleCheck, CircleAlert, CircleHelp } from 'lucide-react';
import type { TrafficLight } from '../shared/types.js';
import { NOT_MEASURED } from '../shared/constants.js';

const LIGHT_STYLE: Record<TrafficLight, { dot: string; label: string; icon: typeof CircleDot; text: string }> = {
  green: { dot: 'bg-green-500', label: '做到位了', icon: CircleCheck, text: 'text-green-700' },
  yellow: { dot: 'bg-amber-500', label: '还有空间', icon: CircleAlert, text: 'text-amber-700' },
  red: { dot: 'bg-red-500', label: '需要补上', icon: CircleDot, text: 'text-red-700' },
  unknown: { dot: 'bg-slate-400', label: NOT_MEASURED, icon: CircleHelp, text: 'text-slate-500' },
};

interface Props {
  lights: { light_mention: TrafficLight; light_recommendation: TrafficLight; light_link: TrafficLight };
  onLightClick?: (dim: 'mention' | 'recommendation' | 'link') => void;
}

// 三盏独立灯：禁任何汇总字段（MU-2 / DC-M-1 / INV-M-1）
export function TrafficLightTrio({ lights, onLightClick }: Props) {
  const items = [
    { dim: 'mention' as const, name: '有没有提到你', state: lights.light_mention },
    { dim: 'recommendation' as const, name: '有没有推荐你', state: lights.light_recommendation },
    { dim: 'link' as const, name: '有没有给出链接', state: lights.light_link },
  ];
  return (
    <div className="grid grid-cols-3 gap-3" data-testid="traffic-light-trio">
      {items.map(({ dim, name, state }) => {
        const s = LIGHT_STYLE[state];
        const Icon = s.icon;
        return (
          <button
            key={dim}
            type="button"
            onClick={() => onLightClick?.(dim)}
            className="cursor-pointer flex flex-col items-center gap-2 rounded-card border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label={`${name}：${s.label}`}
          >
            <Icon className={`w-6 h-6 ${s.dot.replace('bg-', 'text-')}`} aria-hidden="true" />
            <span className={`w-3 h-3 rounded-full ${s.dot}`} aria-hidden="true" />
            <span className="text-xs font-medium text-ink dark:text-slate-200 text-center">{name}</span>
            <span className={`text-[11px] ${s.text} dark:text-slate-300`}>{s.label}</span>
          </button>
        );
      })}
    </div>
  );
}
