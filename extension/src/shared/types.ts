export type DisclosureLevel = 'ly0' | 'ly1' | 'ly2';
export type TrafficLight = 'red' | 'yellow' | 'green' | 'unknown';
export type TrafficDim = 'mention' | 'recommendation' | 'link';
export type FlagName =
  | 'aeo_delta_20261116' | 'aeo_competitor_20261116' | 'aeo_social_signals_20261117'
  | 'aeo_customer_facing_20261120' | 'aeo_seven_products_20261123' | 'aeo_minimal_ui_20261126';

export interface ThreeLights {
  light_mention: TrafficLight;
  light_recommendation: TrafficLight;
  light_link: TrafficLight;
}

export interface OneLineReport {
  level: DisclosureLevel;
  sentence: string;
  lights: ThreeLights;
  unknown_text: string;
  source_ref: string | null;
  expert_view?: string;
}

export interface ImprovementCard { rank: number; text: string; fallback: boolean; source_ref: string | null }

export interface Settings {
  apiBase: string;
  brandId: number;
  workspaceId: number;
  flags: Record<FlagName, boolean>;
}
