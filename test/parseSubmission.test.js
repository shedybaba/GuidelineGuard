import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adfToText } from '../src/lib/adfToText.js';
import { parseSubmission, readTaskLabels } from '../src/lib/parseSubmission.js';
import { bulletList, codeBlock, doc, heading, orderedList, paragraph, strong } from '../src/lib/adf.js';

test('adfToText handles headings, paragraphs, lists, code and breaks', () => {
  const adf = doc(
    heading(3, 'Input'),
    paragraph(strong('User prompt: '), 'Hi'),
    bulletList(['one', 'two']),
    orderedList(['first', 'second']),
    codeBlock('a = 1\nb = 2'),
    { type: 'paragraph', content: [{ type: 'text', text: 'line1' }, { type: 'hardBreak' }, { type: 'text', text: 'line2' }] },
  );
  assert.equal(
    adfToText(adf),
    'Input\nUser prompt: Hi\n- one\n- two\n1. first\n2. second\na = 1\nb = 2\nline1\nline2',
  );
});

test('adfToText handles tables, mentions and empty input', () => {
  const adf = {
    type: 'doc',
    content: [
      {
        type: 'table',
        content: [{
          type: 'tableRow',
          content: [
            { type: 'tableCell', content: [paragraph('a')] },
            { type: 'tableCell', content: [paragraph('b')] },
          ],
        }],
      },
      { type: 'paragraph', content: [{ type: 'mention', attrs: { text: '@Amaka' } }] },
    ],
  };
  assert.equal(adfToText(adf), 'a | b\n@Amaka');
  assert.equal(adfToText(null), '');
  assert.equal(adfToText('plain'), 'plain');
});

test('splits sections written as headings', () => {
  const text = 'Input\nUser prompt: x\nAssistant response: y\nLabel\nPOOR\nRationale\nBecause.\nMore.';
  assert.deepEqual(parseSubmission(text), {
    input: 'User prompt: x\nAssistant response: y',
    label: 'POOR',
    rationale: 'Because.\nMore.',
  });
});

test('splits sections written inline with colons', () => {
  const text = 'Input: the prompt\nLabel: acceptable\nRationale: it is fine.';
  assert.deepEqual(parseSubmission(text), { input: 'the prompt', label: 'acceptable', rationale: 'it is fine.' });
});

test('handles markdown headings and bold section names', () => {
  const text = '## Input\nprompt\n**Label:** EXCELLENT\n__Rationale__\nreasons';
  assert.deepEqual(parseSubmission(text), { input: 'prompt', label: 'EXCELLENT', rationale: 'reasons' });
});

test('is case-insensitive and tolerates spacing', () => {
  const text = '  INPUT :  p\n label\n "POOR". \n RATIONALE\n r';
  assert.deepEqual(parseSubmission(text), { input: 'p', label: 'POOR', rationale: 'r' });
});

test('returns null for missing or empty sections', () => {
  assert.deepEqual(parseSubmission('Input\nprompt\nLabel\nPOOR'), { input: 'prompt', label: 'POOR', rationale: null });
  assert.deepEqual(parseSubmission('Input\n\nLabel: \nRationale\n  '), { input: null, label: null, rationale: null });
  assert.deepEqual(parseSubmission(''), { input: null, label: null, rationale: null });
});

test('does not treat sentences that start with a section name as headers', () => {
  const text = 'Input\nprompt\nLabel\nPOOR\nRationale\nLabel choice was hard.\nInput was long.';
  assert.equal(parseSubmission(text).rationale, 'Label choice was hard.\nInput was long.');
});

test('only the first header of each section starts it', () => {
  const text = 'Input\nprompt text\nLabel: POOR\nRationale\nfirst\nLabel: EXCELLENT';
  const result = parseSubmission(text);
  assert.equal(result.label, 'POOR');
  assert.equal(result.rationale, 'first\nLabel: EXCELLENT');
});

test('reads annotator, reviewer and GuidelineGuard labels', () => {
  assert.deepEqual(readTaskLabels(['annotator-amaka', 'reviewer-pass', 'gg-flag']), {
    annotator: 'amaka',
    reviewerVerdict: 'PASS',
    ggLabel: 'FLAG',
  });
  assert.deepEqual(readTaskLabels(['reviewer-fail', 'gg-needs-human', 'other']), {
    annotator: null,
    reviewerVerdict: 'FAIL',
    ggLabel: 'NEEDS_HUMAN',
  });
  assert.deepEqual(readTaskLabels(), { annotator: null, reviewerVerdict: null, ggLabel: null });
});
