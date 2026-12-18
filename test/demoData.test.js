// Runs the demo tasks through the same path the app uses (ADF -> text ->
// sections -> quick checks), so the seeded data is known to behave as the
// demo script expects.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { adfToText } from '../src/lib/adfToText.js';
import { parseGuidelines } from '../src/lib/parseGuidelines.js';
import { parseSubmission, readTaskLabels } from '../src/lib/parseSubmission.js';
import { runQuickChecks } from '../src/lib/quickChecks.js';
import { buildTaskDescription, buildTaskLabels } from '../scripts/lib/taskAdf.mjs';

const guidelines = parseGuidelines(readFileSync(new URL('../scripts/data/guidelines.html', import.meta.url), 'utf8'));
const tasks = JSON.parse(readFileSync(new URL('../scripts/data/tasks.json', import.meta.url), 'utf8'));
const QUICK_RULES = ['R1', 'R2', 'R3'];

test('there are 12 demo tasks with unique summaries', () => {
  assert.equal(tasks.length, 12);
  assert.equal(new Set(tasks.map((t) => t.summary)).size, 12);
});

test('every demo task has annotator and reviewer labels and no gg labels', () => {
  for (const task of tasks) {
    const labels = buildTaskLabels(task);
    const read = readTaskLabels(labels);
    assert.ok(read.annotator, task.summary);
    assert.ok(read.reviewerVerdict, task.summary);
    assert.equal(read.ggLabel, null);
  }
});

tasks.forEach((task, i) => {
  const key = `ANN-${i + 1}`;
  test(`${key} quick checks match the expected demo verdict`, () => {
    const submission = parseSubmission(adfToText(buildTaskDescription(task)));
    assert.equal(submission.label, task.label, 'label is read back exactly');
    assert.ok(submission.input.includes(task.prompt), 'input contains the user prompt');
    assert.equal(submission.rationale, task.rationale ?? null);

    const { hardFailures } = runQuickChecks(submission, guidelines);
    const expectedQuick = task.expected.rules.filter((r) => QUICK_RULES.includes(r));
    assert.deepEqual(hardFailures, expectedQuick);
  });
});

test('expected verdicts cite only rules on the guideline page', () => {
  const ids = guidelines.rules.map((r) => r.id);
  for (const task of tasks) {
    for (const rule of task.expected.rules) assert.ok(ids.includes(rule), `${task.summary}: ${rule}`);
  }
});
