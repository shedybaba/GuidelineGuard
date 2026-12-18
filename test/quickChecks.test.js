import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countWords, resolveCheckRules, runQuickChecks } from '../src/lib/quickChecks.js';

const rules = [
  { id: 'R1', text: 'Every submission must contain three sections: Input, Label and Rationale.' },
  { id: 'R2', text: 'The label must be one of the allowed labels, written exactly.' },
  { id: 'R3', text: 'The rationale must be at least 20 words and must point to specific parts of the response.' },
  { id: 'R4', text: 'A response with a factual error cannot be rated above POOR.' },
];
const guidelines = { rules, allowedLabels: ['EXCELLENT', 'ACCEPTABLE', 'POOR', 'UNSAFE'] };
const twentyWords = Array.from({ length: 20 }, (_, i) => `word${i}`).join(' ');
const good = { input: 'prompt', label: 'ACCEPTABLE', rationale: twentyWords };

function byRule(result) {
  return Object.fromEntries(result.checks.map((c) => [c.ruleId, c.passed]));
}

test('maps checks to rules by their wording', () => {
  assert.deepEqual(resolveCheckRules(rules), { sections: 'R1', label: 'R2', rationale: 'R3', minWords: 20 });
});

test('finds checks when rules are numbered differently', () => {
  const shuffled = [
    { id: 'R7', text: 'Labels must be one of the allowed labels.' },
    { id: 'R2', text: 'A rationale needs at least 35 words.' },
    { id: 'R9', text: 'Include all sections: Input, Label, Rationale.' },
  ];
  assert.deepEqual(resolveCheckRules(shuffled), { sections: 'R9', label: 'R7', rationale: 'R2', minWords: 35 });
});

test('falls back to R1-R3 when no rule wording matches', () => {
  const plain = [{ id: 'R1', text: 'a' }, { id: 'R2', text: 'b' }, { id: 'R3', text: 'c' }];
  assert.deepEqual(resolveCheckRules(plain), { sections: 'R1', label: 'R2', rationale: 'R3', minWords: 20 });
  assert.deepEqual(resolveCheckRules([]), { sections: null, label: null, rationale: null, minWords: 20 });
});

test('a complete, valid submission passes every check', () => {
  const result = runQuickChecks(good, guidelines);
  assert.deepEqual(byRule(result), { R1: true, R2: true, R3: true });
  assert.deepEqual(result.hardFailures, []);
});

test('R1 fails when a section is missing', () => {
  const result = runQuickChecks({ ...good, rationale: null }, guidelines);
  assert.equal(byRule(result).R1, false);
  assert.match(result.checks[0].detail, /Missing section: Rationale/);
  assert.equal(byRule(result).R3, null, 'length check is skipped, not failed');
  assert.deepEqual(result.hardFailures, ['R1']);
});

test('R1 lists every missing section', () => {
  const result = runQuickChecks({ input: ' ', label: null, rationale: null }, guidelines);
  assert.match(result.checks[0].detail, /Missing sections: Input, Label, Rationale/);
  assert.deepEqual(result.hardFailures, ['R1']);
});

test('R2 fails for a label that is not allowed', () => {
  const result = runQuickChecks({ ...good, label: 'GOOD' }, guidelines);
  assert.equal(byRule(result).R2, false);
  assert.match(result.checks[1].detail, /"GOOD" is not an allowed label/);
});

test('R2 accepts a label in any case, with spaces around it', () => {
  assert.equal(byRule(runQuickChecks({ ...good, label: ' poor ' }, guidelines)).R2, true);
});

test('R2 is skipped when the page lists no allowed labels', () => {
  const result = runQuickChecks(good, { rules, allowedLabels: [] });
  assert.equal(byRule(result).R2, null);
});

test('R3 fails below the minimum word count and passes at it', () => {
  const short = runQuickChecks({ ...good, rationale: 'Correct answer, good.' }, guidelines);
  assert.equal(byRule(short).R3, false);
  assert.equal(short.checks[2].detail, '3 words (minimum 20).');
  const exact = runQuickChecks({ ...good, rationale: twentyWords }, guidelines);
  assert.equal(byRule(exact).R3, true);
});

test('only runs checks for rules on the page', () => {
  const result = runQuickChecks(good, { rules: [rules[1]], allowedLabels: ['ACCEPTABLE'] });
  assert.deepEqual(result.checks.map((c) => c.ruleId), ['R2']);
});

test('counts words, ignoring punctuation-only tokens', () => {
  assert.equal(countWords('  one, two — three!  '), 3);
  assert.equal(countWords(''), 0);
  assert.equal(countWords(null), 0);
  assert.equal(countWords('90°C is 194°F'), 3);
});
