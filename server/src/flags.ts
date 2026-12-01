// 七个 feature flag 注册表（正交，互不影响）
export const FLAGS = {
  aeo_delta_20261116: false,
  aeo_competitor_20261116: false,
  aeo_social_signals_20261117: false,
  aeo_customer_facing_20261120: false,
  aeo_seven_products_20261123: false,
  aeo_minimal_ui_20261126: false,
} as const;

export type FlagName = keyof typeof FLAGS;

const state: Record<FlagName, boolean> = { ...FLAGS };

export function isFlagOn(flag: FlagName): boolean {
  return state[flag];
}

export function setFlag(flag: FlagName, on: boolean): void {
  state[flag] = on;
}

export function resetFlags(): void {
  Object.assign(state, FLAGS);
}

export function allFlags(): Record<FlagName, boolean> {
  return { ...state };
}

// 第五批基线：即使所有 flag 关闭也始终保持的基础路由（10 条，0 新增顶级路由）
export const BASE_TOP_ROUTES = [
  '/', '/brand/:brandId', '/competitors', '/account', '/market',
  '/finance', '/ads', '/agents', '/attribution', '/facts',
] as const;

// 第六批二级路由（spec §1.1，非顶级）
export const SEVEN_PRODUCTS_SUBROUTES = [
  '/agents/builder/:id', '/agents/runs/:execId',
] as const;
