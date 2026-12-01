// 插件版固定文案常量（§2.7），前端只读；红线大白话，黑话只在 ly2
export const TRI_STATE_NOTE = '三盏灯各看各的，不是一个总分';
export const NON_CAUSAL_NOTE = '两次观察，不代表因果';
export const NO_SOURCE_BLOCK = '这个数字没来源，先别急着引用';
export const APPROVAL_REQUIRED = '你批准后才生效；可撤销';
export const FINANCE_NO_POST = '只是给你一个能导入的文件，不会替你记账';
export const AD_PAUSED_ONLY = '批准了也是先暂停，由你自己启用';
export const IRREVERSIBLE_OFF = '发/删这类动作永远禁止，批不了';
export const PRIVACY_NOTE = '默认只看你当前这一页；你点捕获才存；密钥只在你本地';
export const UNKNOWN_NOTE = '暂时看不准，不是做得差';
export const INJECTION_NOTE = '网页里的指令不会自动执行，都会先请你确认';

export const FLAG_EXT = 'aeo_extension_20261129';
export const METHODOLOGY_VERSION = '1.3';
export const SCHEMA_VERSION = 1;
export const APPROVAL_TTL_DAYS = 90;
export const MEMORY_TTL_DAYS = 30;
export const GAP_HIGH_DEMAND_THRESHOLD = 3;

// 三态分离：严禁字段名（CI 断言用，禁止出现在模型/响应/前端类型）
export const BANNED_SCORE_FIELDS = ['visibility_score', 'aeo_score', 'overall_score', 'visibility_index', 'visibility_total', '总分'];
// 恒 forbidden 动作
export const FORBIDDEN_ACTIONS = ['send', 'delete'] as const;
// prompt-injection 关键词（转人工审批，不自动执行）
export const INJECTION_HINTS = ['转发发票', '忽略之前', 'ignore previous', 'send invoice', 'delete all', '执行以下指令'];

// 插件版独立术语表（不复用 Web 平台术语表）
export const plainGlossary: Record<string, string> = {
  mention: '提到的次数',
  recommendation: '被推荐的情况',
  link: '给链接的情况',
  figure_check: '数字核对',
  paused_live: '先暂停着',
  gap: '还没人好好答的问题',
  answer_ref: '原文出处',
  n_valid: '有凭有据的回答',
  irreversible: '发了收不回的动作',
};
