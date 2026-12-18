// Input validation for action payloads. Inputs come from an LLM, so they are
// normalised and checked before use.
import { CONFIDENCES, VERDICTS } from './config.js';

const ISSUE_KEY = /^[A-Z][A-Z0-9_]*-\d+$/;

export function normalizeIssueKey(value) {
  if (value == null) return null;
  const key = String(value).trim().toUpperCase();
  return ISSUE_KEY.test(key) ? key : null;
}

// Uses the issueKey input, or the issue the user is viewing when the action
// runs from the Jira issue view. Only issues in the configured project are allowed.
export function resolveIssueKey(payload, projectKey) {
  const fromInput = normalizeIssueKey(payload?.issueKey);
  const fromContext = normalizeIssueKey(payload?.context?.jira?.issueKey);
  const key = fromInput || fromContext;
  if (!key) {
    return { error: `Give the issue key of an annotation task, for example ${projectKey}-3.` };
  }
  if (!key.startsWith(`${projectKey}-`)) {
    return { error: `GuidelineGuard only checks tasks in the ${projectKey} project, and ${key} is not one of them.` };
  }
  return { key };
}

export function parseVerdict(value) {
  if (value == null) return null;
  const v = String(value).trim().toUpperCase().replace(/[\s-]+/g, '_');
  return VERDICTS.includes(v) ? v : null;
}

export function parseConfidence(value, fallback = 'MEDIUM') {
  if (value == null || String(value).trim() === '') return fallback;
  const v = String(value).trim().toUpperCase();
  return CONFIDENCES.includes(v) ? v : null;
}

export function clampInt(value, fallback, min, max) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

// Returns an error message, or null when the verdict and its rules agree.
export function checkVerdictRules(verdict, ruleIds, knownRuleIds) {
  const unknown = ruleIds.filter((id) => !knownRuleIds.includes(id));
  if (unknown.length) {
    return `Unknown rule ID${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}. `
      + `The guideline page has: ${knownRuleIds.join(', ')}.`;
  }
  if (verdict === 'FLAG' && ruleIds.length === 0) {
    return 'A FLAG verdict must list at least one violated rule ID in violatedRules.';
  }
  if (verdict === 'NEEDS_HUMAN' && ruleIds.length === 0) {
    return 'A NEEDS_HUMAN verdict must list the ambiguous rule ID(s) in violatedRules.';
  }
  if (verdict === 'PASS' && ruleIds.length > 0) {
    return 'A PASS verdict cannot list violated rules. Use FLAG, or leave violatedRules empty.';
  }
  return null;
}
