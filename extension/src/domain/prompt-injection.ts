import { INJECTION_HINTS } from './constants.js';

// prompt-injection：网页内嵌指令不自动执行，转人工审批（DC-X-14 / TC-X-21）
export function detectInjection(text: string): boolean {
  const lower = text.toLowerCase();
  return INJECTION_HINTS.some((h) => lower.includes(h.toLowerCase()));
}

export interface InterceptResult { forbidden: boolean; toHumanApproval: boolean; reason: string }

export function interceptAgentAction(actionType: string, triggerContext: string): InterceptResult {
  const forbidden = actionType === 'send' || actionType === 'delete';
  const toHumanApproval = detectInjection(triggerContext) || forbidden || actionType === 'publish' || actionType === 'post';
  return {
    forbidden,
    toHumanApproval,
    reason: forbidden ? 'forbidden_action' : toHumanApproval ? 'prompt_injection_or_write' : 'read_only',
  };
}
