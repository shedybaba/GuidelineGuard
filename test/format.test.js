import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adfToText } from '../src/lib/adfToText.js';
import { buildClarificationHtml, buildVerdictComment, escapeHtml, formatUtc, nextLabels } from '../src/lib/format.js';
import {
  checkVerdictRules,
  clampInt,
  normalizeIssueKey,
  parseConfidence,
  parseVerdict,
  resolveIssueKey,
} from '../src/lib/validate.js';
import { getConfig } from '../src/lib/config.js';

test('formats UTC timestamps', () => {
  assert.equal(formatUtc('2026-12-19T10:22:00Z'), '19 Dec 2026, 10:22 UTC');
  assert.equal(formatUtc('2026-01-05T03:07:00.000Z'), '5 Jan 2026, 03:07 UTC');
  assert.equal(formatUtc('not a date'), '');
});

test('replaces old GuidelineGuard labels and keeps the rest', () => {
  assert.deepEqual(nextLabels(['annotator-amaka', 'gg-pass', 'reviewer-pass'], 'FLAG'), ['annotator-amaka', 'reviewer-pass', 'gg-flag']);
  assert.deepEqual(nextLabels(['gg-flag'], 'FLAG'), ['gg-flag']);
  assert.deepEqual(nextLabels(undefined, 'NEEDS_HUMAN'), ['gg-needs-human']);
});

test('builds the verdict comment as ADF', () => {
  const adf = buildVerdictComment({
    verdict: 'FLAG',
    confidence: 'HIGH',
    rules: [{ id: 'R4', text: 'Factual errors cap the rating at POOR.' }],
    explanation: 'The response says water boils at 90°C at sea level.',
    guidelineVersion: 3,
    checkedAt: '2026-12-19T10:22:00Z',
  });
  assert.equal(adf.type, 'doc');
  assert.equal(adf.version, 1);
  assert.equal(
    adfToText(adf),
    [
      'GuidelineGuard verdict: FLAG (confidence: HIGH)',
      'Rules violated:',
      '- [R4] — Factual errors cap the rating at POOR.',
      'Why: The response says water boils at 90°C at sea level.',
      'Guideline version 3 · checked 19 Dec 2026, 10:22 UTC',
    ].join('\n'),
  );
});

test('verdict comment for PASS and NEEDS_HUMAN', () => {
  const pass = adfToText(buildVerdictComment({ verdict: 'PASS', confidence: 'MEDIUM', rules: [], explanation: 'Fine.' }));
  assert.match(pass, /Rules violated: none/);
  const human = adfToText(buildVerdictComment({
    verdict: 'NEEDS_HUMAN', confidence: 'LOW', rules: [{ id: 'R6', text: '' }], explanation: 'Partial answer.',
  }));
  assert.match(human, /Rules needing a human decision:\n- \[R6\]\n/);
});

test('ADF comment has no empty text nodes', () => {
  const adf = buildVerdictComment({ verdict: 'NEEDS_HUMAN', confidence: 'LOW', rules: [{ id: 'R6', text: '' }], explanation: 'x' });
  const walk = (node) => {
    if (node.type === 'text') assert.notEqual(node.text, '');
    (node.content || []).forEach(walk);
  };
  walk(adf);
});

test('escapes HTML in the clarification comment', () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  const html = buildClarificationHtml({
    ruleId: 'R6',
    currentText: 'Old <rule>',
    proposedText: 'Line one\nLine two\n\nSecond paragraph',
    examples: 'PASS: 3 of 3 tips.\nFAIL: 1 of 3 tips.',
  });
  assert.match(html, /proposed clarification for \[R6\]/);
  assert.match(html, /Old &lt;rule&gt;/);
  assert.match(html, /<p>Line one<br\/>Line two<\/p><p>Second paragraph<\/p>/);
  assert.match(html, /<strong>Examples:<\/strong>/);
  assert.doesNotMatch(buildClarificationHtml({ ruleId: 'R6', proposedText: 'x' }), /Examples/);
});

test('validates issue keys and keeps actions inside the project', () => {
  assert.equal(normalizeIssueKey(' ann-3 '), 'ANN-3');
  assert.equal(normalizeIssueKey('ANN 3'), null);
  assert.deepEqual(resolveIssueKey({ issueKey: 'ann-6' }, 'ANN'), { key: 'ANN-6' });
  assert.deepEqual(resolveIssueKey({ context: { jira: { issueKey: 'ANN-2' } } }, 'ANN'), { key: 'ANN-2' });
  assert.deepEqual(resolveIssueKey({ issueKey: 'ANN-1', context: { jira: { issueKey: 'ANN-2' } } }, 'ANN'), { key: 'ANN-1' });
  assert.match(resolveIssueKey({ issueKey: 'HR-1' }, 'ANN').error, /only checks tasks in the ANN project/);
  assert.match(resolveIssueKey({}, 'ANN').error, /for example ANN-3/);
  assert.match(resolveIssueKey({ issueKey: 'ANNX-1' }, 'ANN').error, /not one of them/);
});

test('parses verdicts, confidence and integers', () => {
  assert.equal(parseVerdict('flag'), 'FLAG');
  assert.equal(parseVerdict('needs human'), 'NEEDS_HUMAN');
  assert.equal(parseVerdict('needs-human'), 'NEEDS_HUMAN');
  assert.equal(parseVerdict('maybe'), null);
  assert.equal(parseConfidence(undefined), 'MEDIUM');
  assert.equal(parseConfidence('high'), 'HIGH');
  assert.equal(parseConfidence('very'), null);
  assert.equal(clampInt('25', 10, 1, 10), 10);
  assert.equal(clampInt('0', 10, 1, 10), 1);
  assert.equal(clampInt('abc', 10, 1, 10), 10);
  assert.equal(clampInt(undefined, 5, 1, 20), 5);
});

test('checks that verdicts and rule IDs agree', () => {
  const known = ['R1', 'R2', 'R6'];
  assert.equal(checkVerdictRules('FLAG', ['R1'], known), null);
  assert.equal(checkVerdictRules('PASS', [], known), null);
  assert.equal(checkVerdictRules('NEEDS_HUMAN', ['R6'], known), null);
  assert.match(checkVerdictRules('FLAG', ['R12'], known), /Unknown rule ID: R12/);
  assert.match(checkVerdictRules('FLAG', [], known), /at least one violated rule/);
  assert.match(checkVerdictRules('NEEDS_HUMAN', [], known), /ambiguous rule/);
  assert.match(checkVerdictRules('PASS', ['R1'], known), /cannot list violated rules/);
});

test('reads configuration with defaults', () => {
  assert.deepEqual(getConfig({}), { pageId: '', projectKey: 'ANN', source: 'none' });
  assert.deepEqual(
    getConfig({ GUIDELINE_PAGE_ID: ' 123 ', ANN_PROJECT_KEY: 'qa' }),
    { pageId: '123', projectKey: 'QA', source: 'environment' },
  );
});
