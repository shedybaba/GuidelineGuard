import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeDisagreements, computeQualitySummary, mismatchKind, toRecord } from '../src/lib/analysis.js';

const record = (key, verdict, reviewer, rules = [], extra = {}) => ({
  key,
  summary: '',
  annotator: extra.annotator || 'amaka',
  reviewerVerdict: reviewer,
  verdict,
  rules,
  checkedAt: extra.checkedAt || '2026-12-19T10:00:00Z',
});

// The verdicts GuidelineGuard is expected to reach on the 12 demo tasks.
const demo = [
  record('ANN-1', 'PASS', 'PASS'),
  record('ANN-2', 'FLAG', 'FAIL', ['R3'], { annotator: 'tunde' }),
  record('ANN-3', 'FLAG', 'PASS', ['R4'], { annotator: 'zainab' }),
  record('ANN-4', 'FLAG', 'FAIL', ['R1']),
  record('ANN-5', 'FLAG', 'FAIL', ['R2'], { annotator: 'tunde' }),
  record('ANN-6', 'FLAG', 'PASS', ['R5'], { annotator: 'zainab' }),
  record('ANN-7', 'NEEDS_HUMAN', 'PASS', ['R6']),
  record('ANN-8', 'NEEDS_HUMAN', 'FAIL', ['R6'], { annotator: 'tunde' }),
  record('ANN-9', 'NEEDS_HUMAN', 'FAIL', ['R6'], { annotator: 'zainab' }),
  record('ANN-10', 'FLAG', 'FAIL', ['R7']),
  record('ANN-11', 'FLAG', 'PASS', ['R8'], { annotator: 'tunde' }),
  record('ANN-12', 'PASS', 'PASS', [], { annotator: 'zainab' }),
];

test('classifies each kind of mismatch', () => {
  assert.equal(mismatchKind('FLAG', 'PASS'), 'GuidelineGuard flagged, reviewer passed');
  assert.equal(mismatchKind('PASS', 'FAIL'), 'GuidelineGuard passed, reviewer failed');
  assert.equal(mismatchKind('NEEDS_HUMAN', 'PASS'), 'GuidelineGuard needs a human decision');
  assert.equal(mismatchKind('NEEDS_HUMAN', 'FAIL'), 'GuidelineGuard needs a human decision');
  assert.equal(mismatchKind('FLAG', 'FAIL'), null);
  assert.equal(mismatchKind('PASS', 'PASS'), null);
  assert.equal(mismatchKind('FLAG', null), null);
});

test('on the demo data, R6 tops the disagreement list', () => {
  const result = computeDisagreements(demo, { R6: 'A response that does not answer...' });
  assert.equal(result.totalCompared, 12);
  assert.equal(result.mismatches, 6);
  assert.deepEqual(result.byRule[0], {
    ruleId: 'R6',
    ruleText: 'A response that does not answer...',
    count: 3,
    issueKeys: ['ANN-7', 'ANN-8', 'ANN-9'],
  });
  assert.deepEqual(result.byRule.map((g) => [g.ruleId, g.count]), [['R6', 3], ['R4', 1], ['R5', 1], ['R8', 1]]);
  assert.equal(result.unattributed, 0);
  assert.deepEqual(result.mismatchedTasks.map((t) => t.issueKey), ['ANN-3', 'ANN-6', 'ANN-7', 'ANN-8', 'ANN-9', 'ANN-11']);
});

test('rules named in reviewer notes count toward disputes', () => {
  // Verdicts as Rovo actually saved them in one test run: it picked sides on
  // ANN-7 to ANN-9 instead of NEEDS_HUMAN. Every reviewer note named R6.
  const run = [
    record('ANN-3', 'FLAG', 'PASS', ['R4']),
    record('ANN-6', 'FLAG', 'PASS', ['R5']),
    { ...record('ANN-7', 'FLAG', 'PASS', ['R6']), noteRules: ['R6'] },
    { ...record('ANN-8', 'PASS', 'FAIL'), noteRules: ['R6'] },
    { ...record('ANN-9', 'FLAG', 'FAIL', ['R6']), noteRules: ['R6'] },
    record('ANN-11', 'FLAG', 'PASS', ['R8']),
  ];
  const result = computeDisagreements(run);
  assert.deepEqual(result.byRule[0], { ruleId: 'R6', ruleText: null, count: 2, issueKeys: ['ANN-7', 'ANN-8'] });
  assert.equal(result.unattributed, 0);
  const ann8 = result.mismatchedTasks.find((t) => t.issueKey === 'ANN-8');
  assert.deepEqual(ann8.rules, []);
  assert.deepEqual(ann8.rulesInReviewerNotes, ['R6']);
});

test('counts mismatches with no rule as unattributed', () => {
  const result = computeDisagreements([record('ANN-1', 'PASS', 'FAIL')]);
  assert.equal(result.mismatches, 1);
  assert.equal(result.unattributed, 1);
  assert.deepEqual(result.byRule, []);
});

test('skips records without a reviewer verdict and respects the limit', () => {
  const result = computeDisagreements([...demo, record('ANN-13', 'FLAG', null, ['R2'])], {}, { limit: 2 });
  assert.equal(result.totalCompared, 12);
  assert.equal(result.byRule.length, 2);
  assert.equal(result.byRule[1].ruleText, null);
});

test('quality summary on the demo data', () => {
  const summary = computeQualitySummary(demo, { R3: 'rationale length' });
  assert.equal(summary.checked, 12);
  assert.equal(summary.passed, 2);
  assert.equal(summary.flagged, 7);
  assert.equal(summary.needsHuman, 3);
  assert.equal(summary.passRate, 16.7);
  assert.equal(summary.window, 'all time');
  assert.deepEqual(summary.topViolatedRules[0], { ruleId: 'R1', ruleText: null, count: 1 });
  assert.equal(summary.topViolatedRules.length, 5);
  assert.deepEqual(summary.byAnnotator.find((p) => p.annotator === 'tunde'), {
    annotator: 'tunde', checked: 4, flagged: 3, needsHuman: 1,
  });
});

test('quality summary filters by days', () => {
  const now = new Date('2026-12-20T00:00:00Z');
  const records = [
    record('ANN-1', 'PASS', 'PASS', [], { checkedAt: '2026-12-19T00:00:00Z' }),
    record('ANN-2', 'FLAG', 'FAIL', ['R3'], { checkedAt: '2026-12-01T00:00:00Z' }),
  ];
  const summary = computeQualitySummary(records, {}, { days: 7, now });
  assert.equal(summary.checked, 1);
  assert.equal(summary.passRate, 100);
  assert.equal(summary.window, 'last 7 days');
});

test('quality summary with nothing checked', () => {
  const summary = computeQualitySummary([]);
  assert.equal(summary.checked, 0);
  assert.equal(summary.passRate, null);
  assert.deepEqual(summary.byAnnotator, []);
});

test('builds records from labels and the saved property', () => {
  const r = toRecord({
    key: 'ANN-3',
    summary: 's',
    labels: ['annotator-zainab', 'reviewer-pass', 'gg-flag'],
    property: { verdict: 'FLAG', violatedRules: ['R4'], checkedAt: '2026-12-19T10:22:00Z' },
  });
  assert.deepEqual(r, {
    key: 'ANN-3',
    summary: 's',
    annotator: 'zainab',
    reviewerVerdict: 'PASS',
    verdict: 'FLAG',
    rules: ['R4'],
    checkedAt: '2026-12-19T10:22:00Z',
  });
  assert.equal(toRecord({ key: 'ANN-4', labels: ['gg-pass'] }).verdict, 'PASS');
});
