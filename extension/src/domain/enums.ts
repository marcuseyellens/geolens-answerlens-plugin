// XU-1～XU-10 枚举契约（固定拼写，API / 存储契约）
export type MentionState = 'mention' | 'recommendation' | 'link';
export type CitationState = 'cited' | 'not_cited' | 'unknown';
export type GapState = 'gap' | 'no_gap' | 'unknown';
export type GapCondition = 'uncontested' | 'high_demand';
export type FigureStatus = 'actual' | 'unverified' | 'budget' | 'forecast' | 'ai_estimate';
export type CampaignState = 'draft' | 'pending_approval' | 'paused_live' | 'live' | 'rejected';
export type ActionTier = 'read_only' | 'draft' | 'irreversible';
export type ApprovalState = 'pending' | 'approved' | 'rejected' | 'expired' | 'revoked' | 'published';
export type DisclosureLevel = 'ly0' | 'ly1' | 'ly2';
export type Verdict = 'green' | 'yellow' | 'red' | 'unknown';
export type ByokProvider = 'openai' | 'anthropic' | 'google' | 'custom';
export type MemoryScope = 'embedding' | 'memory_index' | 'user_profile' | 'org_graph';

export const MENTION_STATES: MentionState[] = ['mention', 'recommendation', 'link'];
export const CITATION_STATES: CitationState[] = ['cited', 'not_cited', 'unknown'];
export const GAP_STATES: GapState[] = ['gap', 'no_gap', 'unknown'];
export const FIGURE_STATUSES: FigureStatus[] = ['actual', 'unverified', 'budget', 'forecast', 'ai_estimate'];
export const CAMPAIGN_STATES: CampaignState[] = ['draft', 'pending_approval', 'paused_live', 'live', 'rejected'];
export const APPROVAL_STATES: ApprovalState[] = ['pending', 'approved', 'rejected', 'expired', 'revoked', 'published'];
export const VERDICTS: Verdict[] = ['green', 'yellow', 'red', 'unknown'];
