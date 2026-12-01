import type { ReactNode } from 'react';
import { GraduationCap, Undo2 } from 'lucide-react';
import type { DisclosureLevel } from '../shared/types.js';
import { EXPERT_GATE_LABEL } from '../shared/constants.js';

interface Props {
  level: DisclosureLevel;
  onToggleExpert: () => void;
  ly0View: ReactNode;
  expertView: ReactNode;
}

// DisclosureGate（EXM-01）：ly0→ly0View / ly1→ly0View+WhyDrawer（由父级控制）/ ly2→专家全量视图
// 常驻右下角 ExpertGate：ly0/ly1 显示"我是专家"，ly2 显示"返回一眼视图"
export function DisclosureGate({ level, onToggleExpert, ly0View, expertView }: Props) {
  const isExpert = level === 'ly2';
  return (
    <div className="relative min-h-full">
      {isExpert ? expertView : ly0View}
      <button
        type="button"
        onClick={onToggleExpert}
        className="cursor-pointer fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 rounded-full bg-primary text-white px-4 py-2 text-xs font-medium shadow-lg transition-all duration-200 hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        aria-label={isExpert ? '返回一眼视图' : EXPERT_GATE_LABEL}
      >
        {isExpert ? <Undo2 className="w-4 h-4" /> : <GraduationCap className="w-4 h-4" />}
        {isExpert ? '返回一眼视图' : EXPERT_GATE_LABEL}
      </button>
    </div>
  );
}
