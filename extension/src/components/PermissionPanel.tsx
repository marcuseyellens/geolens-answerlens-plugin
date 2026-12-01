import { LockKeyhole, Ban, UserCheck } from 'lucide-react';
import { FORBIDDEN_SCOPE } from '../shared/constants.js';

interface Grant { scope: string; decision: string; resource_ref: string }
interface Props {
  grants: Grant[];
  onRequest: (scope: string) => void;
}

// EXD-08 权限逐次批准：send/delete 恒 forbidden，不弹窗
export function PermissionPanel({ grants, onRequest }: Props) {
  const scopes = [
    { name: 'search', label: '搜索公开信息', allowed: true },
    { name: 'read', label: '读取指定页面', allowed: true },
    { name: 'draft', label: '起草内容', allowed: true },
    { name: 'send', label: '发送消息', allowed: false },
    { name: 'delete', label: '删除数据', allowed: false },
  ];
  return (
    <section className="space-y-3" data-testid="permission-panel">
      <div className="flex items-center gap-2">
        <LockKeyhole className="w-5 h-5 text-primary" />
        <h2 className="text-sm font-semibold text-ink dark:text-slate-100">每次都要你点头</h2>
      </div>
      <div className="space-y-2">
        {scopes.map((s) => {
          const grant = grants.find((g) => g.scope === s.name);
          return (
            <div key={s.name} className="flex items-center gap-2 rounded-tight border border-slate-200 dark:border-slate-700 p-2 text-xs">
              {s.allowed ? <UserCheck className="w-4 h-4 text-muted" /> : <Ban className="w-4 h-4 text-red-500" />}
              <span className="flex-1 text-slate-700 dark:text-slate-200">{s.label}</span>
              {!s.allowed ? (
                <span className="text-[10px] text-red-600" title={FORBIDDEN_SCOPE}>已禁用</span>
              ) : (
                <button onClick={() => onRequest(s.name)} className="cursor-pointer rounded-tight border border-slate-300 dark:border-slate-600 px-2 py-1 hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-primary">
                  {grant?.decision === 'granted_once' ? '本次已允许' : '请求授权'}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-muted">允许只生效一次，下次会重新问你。发送和删除永远不可用。</p>
    </section>
  );
}
