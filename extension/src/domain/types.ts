import type {
  MentionState, CitationState, GapState, FigureStatus, CampaignState,
  ActionTier, ApprovalState, DisclosureLevel, Verdict, ByokProvider, MemoryScope,
} from './enums.js';

// 配置层 ALXSettings（EXB-01/03/19）
export interface ALXSettings {
  schemaVersion: number;
  disclosureLevel: DisclosureLevel;
  brandProfile: { name: string; domain: string; aliases: string[]; valueProps: string[] };
  byokKeys: Record<string, { cipherText: string; iv: string; createdAt: number }>;
  privacy: { captureOnClickOnly: true; retentionDays: number };
  approvalPolicy: { ttlDays: number; irreversibleRequiresExtraAuth: true };
  flags: { extensionEnabled: true; p1Enabled: boolean; p2Enabled: boolean };
}

// 数据层 IndexedDB 实体（DC-X-1～15）
export interface AnswerSnapshot {
  answerRef: string; rawText: string; url: string; capturedAt: number;
  sources: string[]; workspaceId: string; flagScope: string;
}
export interface MentionObservation {
  id: string; answerRef: string; mentionState: MentionState;
  mentionFlag: boolean; recommendationFlag: boolean; linkFlag: boolean;
  citationDomains: string[]; verdict: Verdict; observedAt: number;
}
export interface GapEvidence {
  id: string; normalizedQuestion: string; uncontested: boolean; highDemand: boolean;
  demandCount: number; gapState: GapState; answerRefs: string[];
}
export interface FigureCheckRecord {
  id: string; answerRef: string; numberText: string; figureStatus: FigureStatus; sourceAppears: boolean;
}
export interface ApprovalRecord {
  id: string; actionTier: ActionTier; actionType: string; status: ApprovalState;
  proposedBy: string; approvedBy?: string; decidedAt?: number; expiresAt: number;
  triggerContext: string; campaignState?: CampaignState;
  schemaVersion: number; flagScope: string; workspaceId: string;
}
export interface MemoryEntry {
  id: string; content: string; scope: MemoryScope; createdAt: number; ttlDays: 30;
}

// 消息信封（MSG-01～18 统一带 schemaVersion 与 flagScope）
export interface Envelope<T = unknown> {
  type: string; schemaVersion: number; flagScope: string; payload?: T;
  requestId?: string;
}

export const DEFAULT_SETTINGS: ALXSettings = {
  schemaVersion: 1,
  disclosureLevel: 'ly0',
  brandProfile: { name: '', domain: '', aliases: [], valueProps: [] },
  byokKeys: {},
  privacy: { captureOnClickOnly: true, retentionDays: 30 },
  approvalPolicy: { ttlDays: 90, irreversibleRequiresExtraAuth: true },
  flags: { extensionEnabled: true, p1Enabled: false, p2Enabled: false },
};

export const BYOK_PROVIDERS: ByokProvider[] = ['openai', 'anthropic', 'google', 'custom'];
