// Pure helpers for creating the demo data.

// Picks the issue type for demo tasks: "Task" if the project has it, else the
// first standard (non-subtask) type.
export function pickIssueType(types = []) {
  const standard = types.filter((t) => !t.subtask && (t.hierarchyLevel == null || t.hierarchyLevel === 0));
  return standard.find((t) => String(t.name).toLowerCase() === 'task') || standard[0] || null;
}

// The demo tasks whose summary is not in the project yet, in their original
// order, so a fresh project numbers them 1 to 12.
export function tasksToCreate(tasks, existingSummaries) {
  const existing = new Set(existingSummaries);
  return tasks.filter((task) => !existing.has(task.summary));
}
