// 固定文案常量（与后端 constants.ts 对齐，前端从 /minimal/constants 读取，此处为离线回退）
export const DENOMINATOR_SPLIT = '调用成功率与任务完成率分母不同，分开呈现，不可合并';
export const APPROVAL_REQUIRED_7 = '需人工批准后方可生效，AI 不自动改动';
export const FORBIDDEN_SCOPE = '该 agent 无发送/删除权限，请求已被拒绝';
export const TWO_OBSERVATIONS_NOT_CAUSAL = '两次观察，不代表因果——AI 答案本来就波动';
export const NO_SOURCE_BLOCK = '无原始答案来源，该数字已阻断，不进入报告';
export const EXPERT_GATE_LABEL = '我是专家，展开完整数据';
export const NOT_MEASURED = '还没测到，不是做得差';

// 已删 6 路由（CI 静态检查 / 前端不得导航到这些）
export const DELETED_ROUTES = ['/prompts', '/site-audit', '/fix-kit', '/rescan-compare', '/evidence-drawer', '/reports'];

// 六个 flag 名（第七批 + 第六批；其余四个为历史基线）
export const FLAG_NAMES = [
  'aeo_delta_20261116', 'aeo_competitor_20261116', 'aeo_social_signals_20261117',
  'aeo_customer_facing_20261120', 'aeo_seven_products_20261123', 'aeo_minimal_ui_20261126',
] as const;

export const DEFAULT_SETTINGS = {
  apiBase: 'http://127.0.0.1:18098',
  brandId: 1,
  workspaceId: 1,
  flags: {
    aeo_delta_20261116: false,
    aeo_competitor_20261116: false,
    aeo_social_signals_20261117: false,
    aeo_customer_facing_20261120: false,
    aeo_seven_products_20261123: true,
    aeo_minimal_ui_20261126: true,
  },
};
