import { ArrowRight, List } from 'lucide-react';
import type { ImprovementCard as Card } from '../shared/types.js';

interface Props {
  cards: Card[];
  moreCount?: number;
  onCardClick?: (card: Card) => void;
  onMore?: () => void;
}

// EZ-03 三张改善卡：按 priority_rank 取前三，白话文案，无内部杠杆名
export function ImprovementCards({ cards, moreCount = 0, onCardClick, onMore }: Props) {
  return (
    <section className="space-y-3" data-testid="improvement-cards">
      <h2 className="text-sm font-semibold text-ink dark:text-slate-100">这 {cards.length} 件是你现在最该做的，按重要性排好了</h2>
      <ol className="space-y-2">
        {cards.map((card) => (
          <li key={card.rank}>
            <button
              type="button"
              onClick={() => onCardClick?.(card)}
              className="cursor-pointer w-full text-left rounded-card border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 flex items-start gap-3 transition-all duration-200 hover:border-primary hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <span className="shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center">{card.rank}</span>
              <span className="flex-1 text-sm text-slate-700 dark:text-slate-200">{card.text}</span>
              <ArrowRight className="w-4 h-4 text-muted shrink-0 mt-1" />
            </button>
          </li>
        ))}
      </ol>
      {moreCount > 0 && (
        <button type="button" onClick={onMore} className="cursor-pointer inline-flex items-center gap-1 text-xs text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-primary rounded">
          还有 {moreCount} 件次要的 <List className="w-3 h-3" />
        </button>
      )}
    </section>
  );
}
