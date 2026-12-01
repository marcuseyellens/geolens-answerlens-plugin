/// <reference lib="webworker" />
// Background Service Worker：唯一状态写入者（EXB-01/17/20）
import { MSG } from './domain/messages.js';
import { SCHEMA_VERSION, FLAG_EXT, APPROVAL_TTL_DAYS, MEMORY_TTL_DAYS } from './domain/constants.js';
import { decideApproval, advanceCampaign } from './domain/state-machine.js';
import { interceptAgentAction } from './domain/prompt-injection.js';
import { hasPlainKeyInObject } from './domain/byok.js';
import type { ApprovalState, CampaignState } from './domain/enums.js';
import type { Envelope, ALXSettings, ApprovalRecord, AnswerSnapshot } from './domain/types.js';
import { DEFAULT_SETTINGS } from './domain/types.js';

const SETTINGS_KEY = 'alx.settings';
const STORE = 'alx-local';

function now() { return Date.now(); }
function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(STORE, 1);
    req.onupgradeneeded = () => {
      const d = req.result;
      for (const name of ['answerSnapshots', 'mentionObservations', 'gapEvidence', 'figureChecks', 'approvals', 'memory', 'drafts']) {
        if (!d.objectStoreNames.contains(name)) d.createObjectStore(name, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function put(store: string, value: unknown): Promise<void> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(store, 'readwrite');
    tx.objectStore(store).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
async function all<T>(store: string): Promise<T[]> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const req = d.transaction(store).objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

async function getSettings(): Promise<ALXSettings> {
  const got = await chrome.storage.local.get(SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...(got[SETTINGS_KEY] ?? {}) };
}
async function setSettings(s: ALXSettings): Promise<void> { await chrome.storage.local.set({ [SETTINGS_KEY]: s }); }

function ok(payload?: unknown) { return { ok: true, data: payload }; }
function fail(code: number, reason: string) { return { ok: false, code, reason }; }

// 消息路由：所有请求带 schemaVersion 与 flagScope；Background 唯一写入者
async function handle(msg: Envelope): Promise<unknown> {
  if (!msg || typeof msg !== 'object') return fail(400, 'bad_request');
  if (msg.schemaVersion !== SCHEMA_VERSION) return fail(426, 'SCHEMA_MISMATCH');
  if (msg.flagScope !== FLAG_EXT) return fail(400, 'flag_scope_mismatch');

  switch (msg.type) {
    case MSG.HELLO:
      return ok({ schemaVersion: SCHEMA_VERSION, flagScope: FLAG_EXT, methodologyVersion: '1.3' });
    case MSG.GET_STATUS: {
      const s = await getSettings();
      return ok({ disclosureLevel: s.disclosureLevel, flags: s.flags });
    }
    case MSG.CAPTURE_ANSWER: {
      const p = msg.payload as Partial<AnswerSnapshot> | undefined;
      if (!p?.rawText || !p.url) return fail(400, 'missing_fields');
      const snapshot: AnswerSnapshot = {
        answerRef: p.answerRef ?? `${now()}-${p.url}`, rawText: p.rawText, url: p.url,
        capturedAt: now(), sources: p.sources ?? [], workspaceId: p.workspaceId ?? 'default', flagScope: FLAG_EXT,
      };
      await put('answerSnapshots', { ...snapshot, id: snapshot.answerRef });
      return ok({ answerRef: snapshot.answerRef });
    }
    case MSG.GET_ANNOTATIONS: {
      const snaps = await all<AnswerSnapshot>('answerSnapshots');
      return ok(snaps.map((s) => ({ answerRef: s.answerRef, url: s.url, capturedAt: s.capturedAt })));
    }
    case MSG.DISCLOSURE: {
      const p = msg.payload as { level?: string } | undefined;
      if (p?.level) { const s = await getSettings(); s.disclosureLevel = p.level as ALXSettings['disclosureLevel']; await setSettings(s); }
      return ok((await getSettings()).disclosureLevel);
    }
    case MSG.BRAND_PROFILE: {
      const p = msg.payload as Partial<ALXSettings['brandProfile']> | undefined;
      if (p) { const s = await getSettings(); s.brandProfile = { ...s.brandProfile, ...p }; await setSettings(s); }
      return ok((await getSettings()).brandProfile);
    }
    case MSG.SET_BYOK_KEY: {
      // 只接受密文，明文 key 一律拒绝（INV-X-10）
      if (hasPlainKeyInObject(msg.payload)) return fail(400, 'plaintext_key_rejected');
      const p = msg.payload as { provider: string; cipher: { cipherText: string; iv: string; createdAt: number } };
      if (!p?.provider || !p.cipher?.cipherText || !p.cipher?.iv) return fail(400, 'missing_cipher');
      const s = await getSettings();
      s.byokKeys[p.provider] = p.cipher;
      await setSettings(s);
      return ok({ provider: p.provider });
    }
    case MSG.SUBMIT_APPROVAL: {
      const p = msg.payload as Partial<ApprovalRecord> | undefined;
      if (!p?.actionType) return fail(400, 'missing_action_type');
      // approved_by 不可由请求体指定（MSG-10 / INV-X-8）
      if (p.approvedBy) return fail(403, 'approved_by_not_allowed_in_request');
      const rec: ApprovalRecord = {
        id: `apr-${now()}-${Math.random().toString(36).slice(2, 7)}`,
        actionTier: p.actionTier ?? 'draft', actionType: p.actionType, status: 'pending',
        proposedBy: p.proposedBy ?? 'agent', expiresAt: now() + APPROVAL_TTL_DAYS * 86400000,
        triggerContext: p.triggerContext ?? '', campaignState: p.campaignState,
        schemaVersion: SCHEMA_VERSION, flagScope: FLAG_EXT, workspaceId: p.workspaceId ?? 'default',
      };
      await put('approvals', { ...rec, id: rec.id });
      return ok(rec);
    }
    case MSG.DECIDE_APPROVAL: {
      const p = msg.payload as { approvalId?: string; target?: string; actorKind?: 'human' | 'agent'; manualEnable?: boolean } | undefined;
      if (!p?.approvalId) return fail(400, 'missing_approval_id');
      const list = await all<ApprovalRecord & { id: string }>('approvals');
      const rec = list.find((x) => x.id === p.approvalId);
      if (!rec) return fail(404, 'approval_not_found');
      const target = (p.target ?? 'approved') as ApprovalRecord['status'];
      const r = decideApproval(rec.status, rec.actionType, p.actorKind ?? 'agent', target);
      if (!r.ok) return fail(r.code ?? 403, r.reason ?? 'denied');
      await put('approvals', { ...rec, status: r.state as ApprovalState });
      if (rec.campaignState) {
        const to = (r.state === 'approved' ? 'paused_live' : rec.campaignState) as CampaignState;
        const c = advanceCampaign(rec.campaignState, to, 'approval');
        if (c.ok) await put('approvals', { ...rec, status: r.state as ApprovalState, campaignState: c.state as CampaignState });
      }
      return ok(r.state);
    }
    case MSG.GET_APPROVALS: {
      const list = await all<ApprovalRecord>('approvals');
      const p = msg.payload as { actionTier?: string } | undefined;
      return ok(list.filter((x) => !p?.actionTier || x.actionTier === p.actionTier));
    }
    case MSG.AGENT_ACTION_INTERCEPT: {
      const p = msg.payload as { actionType?: string; triggerContext?: string } | undefined;
      return ok(interceptAgentAction(p?.actionType ?? '', p?.triggerContext ?? ''));
    }
    case MSG.PROMPT_INJECTION_GUARD: {
      const p = msg.payload as { text?: string } | undefined;
      return ok(interceptAgentAction('write', p?.text ?? ''));
    }
    case MSG.CREATE_AD_DRAFT: {
      const p = msg.payload as Record<string, unknown> | undefined;
      const draft = { id: `ad-${now()}`, ...p, status: 'draft' };
      await put('drafts', { ...draft, id: draft.id });
      return ok({ draftId: draft.id, status: 'draft' });
    }
    case MSG.GENERATE_DRAFT: {
      const p = msg.payload as Record<string, unknown> | undefined;
      const draft = { id: `draft-${now()}`, ...p, status: 'draft' };
      await put('drafts', { ...draft, id: draft.id });
      return ok(draft);
    }
    case MSG.EXPORT_DRAFT: {
      // 无发布端点：只返回纯文本供 UI 复制/下载（INV-X-4）
      const p = msg.payload as { draftId?: string } | undefined;
      const list = await all<Record<string, unknown> & { id: string }>('drafts');
      const d = list.find((x) => x.id === p?.draftId);
      return ok({ text: d ? JSON.stringify(d, null, 2) : '', publishable: false });
    }
    default:
      return fail(404, 'unknown_message');
  }
}

chrome.runtime.onMessage.addListener((msg: Envelope, _sender, sendResponse) => {
  handle(msg).then(sendResponse).catch((e) => sendResponse(fail(500, String(e?.message ?? e))));
  return true;
});

// 定时清理：记忆 30 天 / 审批 90 天（EXB-18）
chrome.alarms.create('alx-retention', { periodInMinutes: 60 * 24 });
chrome.alarms.onAlarm.addListener(async (a) => {
  if (a.name !== 'alx-retention') return;
  const s = await getSettings();
  s.privacy.retentionDays = MEMORY_TTL_DAYS;
  s.approvalPolicy.ttlDays = APPROVAL_TTL_DAYS;
  await setSettings(s);
});
