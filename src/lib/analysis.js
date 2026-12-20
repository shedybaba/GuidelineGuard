// Aggregations over saved verdicts. Pure functions: no API calls.
import { readTaskLabels } from './parseSubmission.js';

// Builds one record per issue from its labels and saved verdict property.
export function toRecord({ key, summary, labels, property }) {
  const { annotator, reviewerVerdict, ggLabel } = readTaskLabels(labels || []);
  const verdict = property?.verdict || ggLabel || null;
  return {
    key,
    summary: summary || '',
    annotator,
    reviewerVerdict,
    verdict,
    rules: Array.isArray(property?.violatedRules) ? property.violatedRules : [],
    checkedAt: property?.checkedAt || null,
  };
}

// Kinds of disagreement between GuidelineGuard and the human reviewer.
export function mismatchKind(verdict, reviewerVerdict) {
  if (!verdict || !reviewerVerdict) return null;
  if (verdict === 'NEEDS_HUMAN') return 'GuidelineGuard needs a human decision';
  if (verdict === 'FLAG' && reviewerVerdict === 'PASS') return 'GuidelineGuard flagged, reviewer passed';
  if (verdict === 'PASS' && reviewerVerdict === 'FAIL') return 'GuidelineGuard passed, reviewer failed';
  return null;
}

function ruleNumber(id) {
  return Number(String(id).replace(/\D/g, '')) || 0;
}

function byCountThenRule(a, b) {
  return b.count - a.count || ruleNumber(a.ruleId) - ruleNumber(b.ruleId);
}

// ruleTexts: { R1: "...", ... }
// A mismatch involves the rules cited in the saved verdict and, when the
// caller adds them as noteRules, the rules the reviewer named in their notes.
export function computeDisagreements(records, ruleTexts = {}, { limit = 5 } = {}) {
  const compared = records.filter((r) => r.verdict && r.reviewerVerdict);
  const mismatched = compared
    .map((r) => ({ ...r, kind: mismatchKind(r.verdict, r.reviewerVerdict) }))
    .filter((r) => r.kind);

  const groups = new Map();
  let unattributed = 0;
  for (const r of mismatched) {
    const involved = [...new Set([...r.rules, ...(r.noteRules || [])])];
    if (involved.length === 0) unattributed += 1;
    for (const ruleId of involved) {
      if (!groups.has(ruleId)) groups.set(ruleId, { ruleId, ruleText: ruleTexts[ruleId] || null, count: 0, issueKeys: [] });
      const g = groups.get(ruleId);
      g.count += 1;
      g.issueKeys.push(r.key);
    }
  }

  return {
    totalCompared: compared.length,
    mismatches: mismatched.length,
    byRule: [...groups.values()].sort(byCountThenRule).slice(0, limit),
    unattributed,
    mismatchedTasks: mismatched.slice(0, 20).map((r) => ({
      issueKey: r.key,
      ggVerdict: r.verdict,
      reviewerVerdict: r.reviewerVerdict,
      rules: r.rules,
      rulesInReviewerNotes: r.noteRules || [],
      kind: r.kind,
    })),
  };
}

export function computeQualitySummary(records, ruleTexts = {}, { days = null, now = new Date() } = {}) {
  let checked = records.filter((r) => r.verdict);
  if (days) {
    const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    checked = checked.filter((r) => r.checkedAt && new Date(r.checkedAt) >= since);
  }

  const count = (verdict) => checked.filter((r) => r.verdict === verdict).length;
  const passed = count('PASS');
  const flagged = count('FLAG');
  const needsHuman = count('NEEDS_HUMAN');

  const ruleCounts = new Map();
  for (const r of checked.filter((x) => x.verdict === 'FLAG')) {
    for (const ruleId of r.rules) ruleCounts.set(ruleId, (ruleCounts.get(ruleId) || 0) + 1);
  }
  const topViolatedRules = [...ruleCounts.entries()]
    .map(([ruleId, n]) => ({ ruleId, ruleText: ruleTexts[ruleId] || null, count: n }))
    .sort(byCountThenRule)
    .slice(0, 5);

  const people = new Map();
  for (const r of checked) {
    const name = r.annotator || '(unknown)';
    if (!people.has(name)) people.set(name, { annotator: name, checked: 0, flagged: 0, needsHuman: 0 });
    const p = people.get(name);
    p.checked += 1;
    if (r.verdict === 'FLAG') p.flagged += 1;
    if (r.verdict === 'NEEDS_HUMAN') p.needsHuman += 1;
  }

  return {
    window: days ? `last ${days} day${days === 1 ? '' : 's'}` : 'all time',
    checked: checked.length,
    passed,
    flagged,
    needsHuman,
    passRate: checked.length ? Math.round((passed / checked.length) * 1000) / 10 : null,
    topViolatedRules,
    byAnnotator: [...people.values()].sort((a, b) => b.flagged - a.flagged || a.annotator.localeCompare(b.annotator)),
  };
}
