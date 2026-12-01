// 固定文案常量（spec §4.3 / §4.4，不可改）
export const NO_SOURCE_BLOCK = '无原始答案来源，该数字已阻断，不进入报告';
export const APPROVAL_REQUIRED_6 = '需人工批准后方可发布，AI 不自动上线';
export const APPROVAL_REQUIRED_7 = '需人工批准后方可生效，AI 不自动改动';
export const FORBIDDEN_SCOPE = '该 agent 无发送/删除权限，请求已被拒绝';
export const DENOMINATOR_SPLIT = '调用成功率与任务完成率分母不同，分开呈现，不可合并';
export const TWO_OBSERVATIONS_NOT_CAUSAL = '两次观察，不代表因果——AI 答案本来就波动';
export const NOT_MEASURED = '还没测到，不是做得差';
export const EXPERT_GATE_LABEL = '我是专家，展开完整数据';

export const METHODOLOGY_VERSION = '1.3';

// 已删 6 条路由（CI 禁词 / 路由检查）
export const DELETED_ROUTES = [
  '/prompts', '/site-audit', '/fix-kit', '/rescan-compare', '/evidence-drawer', '/reports',
] as const;

// 禁止出现在任何综合分字段的语义词（CI 静态检查，EXD-13 / EXM-11）
export const BANNED_SCORE_FIELDS = [
  'visibility_score', 'overall_success', 'health_score', 'composite_score',
  'overall_score', 'traffic_overall', 'combined_success', 'improvement_pct', 'uplift',
] as const;

// 内部词（禁止出现在 ly0/ly1 客户可见文案）
export const INTERNAL_TERMS = [
  'mention', 'recommendation', 'link', 'n_valid', 'paused_live',
  'ghost citation', 'ghost_citation', 'citation_kind', 'answer_ref', 'span_type',
] as const;

// 能力黑名单（硬编码，不可配置放开）
export const FORBIDDEN_SCOPES = ['send', 'delete'] as const;
