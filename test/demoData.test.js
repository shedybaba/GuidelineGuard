// Runs the demo tasks through the same path the app uses (ADF -> text ->
// sections -> quick checks), so the seeded data is known to behave as the
// demo script expects.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adfToText } from '../src/lib/adfToText.js';
import { parseGuidelines } from '../src/lib/parseGuidelines.js';
import { parseSubmission, readTaskLabels } from '../src/lib/parseSubmission.js';
import { runQuickChecks } from '../src/lib/quickChecks.js';
import { DEMO_GUIDELINES_HTML } from '../src/demo/guidelines.js';
import { pickIssueType, tasksToCreate } from '../src/demo/plan.js';
import { buildTaskDescription, buildTaskLabels } from '../src/demo/taskAdf.js';
import { DEMO_TASKS as tasks } from '../src/demo/tasks.js';

const guidelines = parseGuidelines(DEMO_GUIDELINES_HTML);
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

test('demo setup creates only missing tasks, in their original order', () => {
  const existing = [tasks[0].summary, tasks[4].summary, 'An unrelated issue'];
  const todo = tasksToCreate(tasks, existing);
  assert.equal(todo.length, 10);
  assert.deepEqual(todo.map((t) => t.summary), tasks.filter((_, i) => i !== 0 && i !== 4).map((t) => t.summary));
  assert.equal(tasksToCreate(tasks, tasks.map((t) => t.summary)).length, 0);
});

test('demo setup picks the Task type, else the first standard type', () => {
  const types = [
    { id: '1', name: 'Epic', subtask: false, hierarchyLevel: 1 },
    { id: '2', name: 'Story', subtask: false, hierarchyLevel: 0 },
    { id: '3', name: 'Task', subtask: false, hierarchyLevel: 0 },
    { id: '4', name: 'Subtask', subtask: true, hierarchyLevel: -1 },
  ];
  assert.equal(pickIssueType(types).id, '3');
  assert.equal(pickIssueType(types.filter((t) => t.name !== 'Task')).id, '2');
  assert.equal(pickIssueType([{ id: '9', name: 'Sub', subtask: true }]), null);
  assert.equal(pickIssueType([]), null);
});
