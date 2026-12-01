import { findOne } from '../db/store.js';
import { METHODOLOGY_VERSION } from '../constants.js';

export type TrafficLight = 'red' | 'yellow' | 'green' | 'unknown';
export type TrafficDim = 'mention' | 'recommendation' | 'link';

export interface TrafficInput {
  dim: TrafficDim;
  hits: number;
  nValid: number;
  evidenceAnswerRefs: string[];
}

export interface TrafficOutput {
  dim: TrafficDim;
  light: TrafficLight;
  hitRate: number | null;
  evidenceOk: boolean;
}

// classifier per spec §2.2 / INV-M-1 / INV-M-4 / INV-M-7
export function classify(input: TrafficInput, workspaceId = 1): TrafficOutput {
  const config = findOne<{ high_threshold: number; low_threshold: number }>(
    'traffic_rule_config',
    (r) => r.workspace_id === workspaceId && r.dimension === input.dim,
  );
  const high = config?.high_threshold ?? 0.6;
  const low = config?.low_threshold ?? 0.2;

  // unknown: n_valid = 0（未采样，不判红/黄/绿）
  if (input.nValid <= 0) {
    return { dim: input.dim, light: 'unknown', hitRate: null, evidenceOk: false };
  }

  const hitRate = input.hits / input.nValid;
  const evidenceOk = input.evidenceAnswerRefs.length > 0;

  let light: TrafficLight;
  if (hitRate >= high && evidenceOk) light = 'green';
  else if (hitRate >= low && hitRate < high) light = 'yellow';
  else if (hitRate < low) light = 'red';
  else light = 'yellow'; // 高命中但无证据：yellow（INV-M-4 recommendation 无证据不得 green）

  // recommendation 无 answer_ref 证据不得 green（即使 hitRate >= HIGH）
  if (input.dim === 'recommendation' && !evidenceOk && light === 'green') light = 'yellow';

  return { dim: input.dim, light, hitRate, evidenceOk };
}

export interface ThreeLights {
  light_mention: TrafficLight;
  light_recommendation: TrafficLight;
  light_link: TrafficLight;
  // 禁止：traffic_overall / visibility_score / 任何汇总字段
}

export function classifyThree(inputs: {
  mention: Omit<TrafficInput, 'dim'>;
  recommendation: Omit<TrafficInput, 'dim'>;
  link: Omit<TrafficInput, 'dim'>;
}, workspaceId = 1): ThreeLights {
  return {
    light_mention: classify({ dim: 'mention', ...inputs.mention }, workspaceId).light,
    light_recommendation: classify({ dim: 'recommendation', ...inputs.recommendation }, workspaceId).light,
    light_link: classify({ dim: 'link', ...inputs.link }, workspaceId).light,
  };
}

export function validateNoAggregate(obj: Record<string, unknown>): void {
  const banned = ['traffic_overall', 'visibility_score', 'overall_score', 'combined_light', 'score'];
  for (const k of banned) {
    if (k in obj) throw new Error(`INV-M-1: prohibited aggregate field ${k}`);
  }
}

export { METHODOLOGY_VERSION };
