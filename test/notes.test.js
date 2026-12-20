// Reviewer notes returned by get-submission.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reviewerNotesFrom, ruleIdsInText } from '../src/lib/notes.js';
import { buildVerdictComment } from '../src/lib/format.js';
import { buildReviewerComment } from '../src/demo/taskAdf.js';
import { DEMO_TASKS } from '../src/demo/tasks.js';

const comment = (body, name = 'Reviewer', created = '2026-12-20T10:00:00.000Z') => ({
  author: { displayName: name },
  created,
  body,
});

test('reads the demo reviewer notes as plain text', () => {
  const ann7 = DEMO_TASKS[6];
  const notes = reviewerNotesFrom([comment(buildReviewerComment(ann7), 'Kemi')]);
  assert.deepEqual(notes, [{ author: 'Kemi', created: '2026-12-20T10:00:00.000Z', text: ann7.reviewerNote }]);
});

test('the three R6 tasks carry notes that read R6 differently', () => {
  const notes = [6, 7, 8].map((i) => reviewerNotesFrom([comment(buildReviewerComment(DEMO_TASKS[i]))])[0].text);
  for (const text of notes) assert.match(text, /R6|question/);
});

test("leaves out GuidelineGuard's own verdict comments", () => {
  const verdict = buildVerdictComment({
    verdict: 'FLAG',
    confidence: 'HIGH',
    rules: [{ id: 'R4', text: 'A response with a factual error...' }],
    explanation: 'Water boils at 100°C at sea level.',
    guidelineVersion: 1,
    checkedAt: '2026-12-20T12:13:00.000Z',
  });
  const notes = reviewerNotesFrom([
    comment(verdict, 'GuidelineGuard user'),
    comment(buildReviewerComment(DEMO_TASKS[8]), 'Tunde'),
  ]);
  assert.equal(notes.length, 1);
  assert.equal(notes[0].author, 'Tunde');
});

test('keeps the most recent notes, shortens long ones, and skips empty ones', () => {
  const doc = (text) => ({ type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });
  const comments = [1, 2, 3, 4, 5, 6, 7].map((n) => comment(doc(`note ${n}`), `R${n}`));
  comments.push(comment({ type: 'doc', version: 1, content: [] }));
  const notes = reviewerNotesFrom(comments);
  assert.deepEqual(notes.map((n) => n.text), ['note 3', 'note 4', 'note 5', 'note 6', 'note 7']);

  const long = reviewerNotesFrom([comment(doc('x'.repeat(1500)))])[0].text;
  assert.equal(long.length, 1001);
  assert.ok(long.endsWith('…'));
});

test('copes with missing fields', () => {
  assert.deepEqual(reviewerNotesFrom(), []);
  assert.deepEqual(reviewerNotesFrom([{}, null]), []);
});

test('finds rule IDs named in notes', () => {
  assert.deepEqual(ruleIdsInText('Under R6 this should be POOR, not ACCEPTABLE.'), ['R6']);
  assert.deepEqual(ruleIdsInText('[R4] applies, and r5; R4 again'), ['R4', 'R5']);
  assert.deepEqual(ruleIdsInText('R2D2 and FR6 are not rules'), []);
  assert.deepEqual(ruleIdsInText('R6 and R12', ['R1', 'R6']), ['R6']);
  assert.deepEqual(ruleIdsInText(null), []);
});

test('each demo reviewer note on ANN-7 to ANN-9 names R6', () => {
  for (const i of [6, 7, 8]) {
    const [note] = reviewerNotesFrom([comment(buildReviewerComment(DEMO_TASKS[i]))]);
    assert.deepEqual(ruleIdsInText(note.text), ['R6'], `ANN-${i + 1}`);
  }
});
