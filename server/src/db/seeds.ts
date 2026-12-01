import { insert, findOne, update, all } from './store.js';
import { TWO_OBSERVATIONS_NOT_CAUSAL, METHODOLOGY_VERSION } from '../constants.js';

// GLOSS-01～24：内部术语 → 客户白话（spec §3.1 / §2.5）
export const GLOSSARY_SEED: Array<[string, string, string]> = [
  ['GLOSS-01', 'mention', 'AI 有没有提到你'],
  ['GLOSS-02', 'recommendation', 'AI 有没有推荐你'],
  ['GLOSS-03', 'link', 'AI 有没有给出你的链接'],
  ['GLOSS-04', 'n_valid', '有效回答次数'],
  ['GLOSS-05', 'paused_live', '暂停中'],
  ['GLOSS-06', 'ghost citation', '没查到来源的引用'],
  ['GLOSS-07', 'ghost_citation_rate', '来源不明的引用比例'],
  ['GLOSS-08', 'citation_source', '引用来源'],
  ['GLOSS-09', 'answer_ref', '原始 AI 回答'],
  ['GLOSS-10', 'n_total', '一共查了多少次'],
  ['GLOSS-11', 'visibility', '被看到的程度'],
  ['GLOSS-12', 'intent_gap', '还没人占的位置'],
  ['GLOSS-13', 'white_gap', '空位'],
  ['GLOSS-14', 'priority_rank', '重要程度排第几'],
  ['GLOSS-15', 'proposal', '帮你拟好的改动'],
  ['GLOSS-16', 'approval', '你同意才算数'],
  ['GLOSS-17', 'publish', '正式生效'],
  ['GLOSS-18', 'agent', '帮你干活的小助手'],
  ['GLOSS-19', 'permission', '每次都要你点头'],
  ['GLOSS-20', 'commitment', '答应过的事'],
  ['GLOSS-21', 'trace', '小助手做事记录'],
  ['GLOSS-22', 'call_success_rate', '每次调用成功的比例'],
  ['GLOSS-23', 'task_completion_rate', '事情办成的比例'],
  ['GLOSS-24', 'answer_share', '被提到的份额'],
];

export function seedGlossary(): void {
  for (const [glossKey, internalTerm, customerPhrase] of GLOSSARY_SEED) {
    if (!findOne('plain_glossary', (r) => r.gloss_key === glossKey)) {
      insert('plain_glossary', {
        gloss_key: glossKey,
        internal_term: internalTerm,
        customer_phrase: customerPhrase,
        min_level: 'ly0',
        locale: 'zh-CN',
      });
    }
  }
}

export function seedDisclaimers(): void {
  const rows = [
    ['TWO_OBSERVATIONS_NOT_CAUSAL', TWO_OBSERVATIONS_NOT_CAUSAL, '两次观察，不代表因果——AI 答案本来就波动', 'before_after'],
    ['APPROVAL_REQUIRED', '需人工批准后方可生效，AI 不自动改动', undefined, 'improvement'],
    ['NOT_MEASURED', '还没测到，不是做得差', 'Not measured yet, not a bad result', 'before_after'],
    ['EXPERT_GATE_LABEL', '我是专家，展开完整数据', 'I am an expert, show full data', 'plan'],
  ];
  for (const [key, textZh, textEn, appliesTo] of rows) {
    if (!findOne('plain_disclaimer', (r) => r.disclaimer_key === key)) {
      insert('plain_disclaimer', { disclaimer_key: key, text_zh: textZh, text_en: textEn, applies_to: appliesTo });
    }
  }
}

export function seedTrafficRules(workspaceId: number): void {
  for (const dimension of ['mention', 'recommendation', 'link']) {
    if (!findOne('traffic_rule_config', (r) => r.workspace_id === workspaceId && r.dimension === dimension)) {
      insert('traffic_rule_config', {
        workspace_id: workspaceId,
        dimension,
        high_threshold: 0.6,
        low_threshold: 0.2,
        methodology_version: METHODOLOGY_VERSION,
      });
    }
  }
}

export function seedAll(): void {
  seedGlossary();
  seedDisclaimers();
}
