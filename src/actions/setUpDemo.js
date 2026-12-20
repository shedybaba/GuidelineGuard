// Creates the demo guideline page and annotation tasks on the user's site and
// points GuidelineGuard at them. Safe to run again: existing content is kept
// and only missing tasks are created.
import { action } from '../lib/action.js';
import { normalizeProjectKey, UserError } from '../lib/config.js';
import { createPage, findPagesByTitle, getSpaceByKey } from '../lib/confluence.js';
import { loadGuidelinePage } from '../lib/data.js';
import { ApiError } from '../lib/http.js';
import {
  addCommentAsUser, createIssue, getCreateIssueTypes, jqlString, searchIssues, setLabels,
} from '../lib/jira.js';
import { getSiteConfig, saveSettings } from '../lib/settings.js';
import { requireProjectAdmin } from '../lib/setup.js';
import { DEMO_GUIDELINES_HTML, DEMO_PAGE_TITLE } from '../demo/guidelines.js';
import { pickIssueType, tasksToCreate } from '../demo/plan.js';
import { buildReviewerComment, buildTaskDescription, buildTaskLabels } from '../demo/taskAdf.js';
import { DEMO_TASKS } from '../demo/tasks.js';

// Actions may run for 55 seconds; stop creating tasks well before that.
const TIME_BUDGET_MS = 40_000;

async function createDemoIssue(projectKey, issueType, task) {
  const fields = {
    project: { key: projectKey },
    issuetype: { id: String(issueType.id) },
    summary: task.summary,
    description: buildTaskDescription(task),
  };
  const labels = buildTaskLabels(task);
  let issue;
  try {
    issue = await createIssue({ ...fields, labels });
  } catch (err) {
    // Some projects leave labels off the create screen; set them afterwards.
    if (!(err instanceof ApiError && err.status === 400 && /label/i.test(err.message))) throw err;
    issue = await createIssue(fields);
    await setLabels(issue.key, labels, { userOnly: true });
  }
  const comment = buildReviewerComment(task);
  if (comment) await addCommentAsUser(issue.key, comment);
  return issue;
}

export const setUpDemo = action('set-up-demo', async (payload) => {
  const started = Date.now();
  const spaceKey = String(payload.spaceKey || '').trim();
  if (!spaceKey) return { error: 'Give the key of the Confluence space for the demo guideline page, for example QA.' };

  let { projectKey } = await getSiteConfig();
  if (payload.projectKey != null && String(payload.projectKey).trim() !== '') {
    projectKey = normalizeProjectKey(payload.projectKey);
    if (!projectKey) return { error: `"${payload.projectKey}" is not a valid Jira project key. Keys look like ANN.` };
  }
  await requireProjectAdmin(projectKey);

  const space = await getSpaceByKey(spaceKey);
  if (!space) return { error: `Confluence space "${spaceKey}" was not found, or you cannot see it.` };

  let page = (await findPagesByTitle(DEMO_PAGE_TITLE, { spaceId: space.id }))[0];
  const pageCreated = !page;
  if (!page) page = await createPage({ spaceId: space.id, title: DEMO_PAGE_TITLE, storageHtml: DEMO_GUIDELINES_HTML });
  const guidelines = await loadGuidelinePage(String(page.id));
  await saveSettings({ pageId: guidelines.pageId, projectKey });

  const issueType = pickIssueType(await getCreateIssueTypes(projectKey));
  if (!issueType) throw new UserError(`The ${projectKey} project has no issue type that tasks can be created with.`);

  const existing = await searchIssues(`project = ${jqlString(projectKey)} ORDER BY created ASC`, {
    fields: ['summary'],
    max: 500,
  });
  const todo = tasksToCreate(DEMO_TASKS, existing.map((i) => i.fields?.summary));

  // One at a time, in order, so a fresh project numbers them 1 to 12.
  const created = [];
  for (const task of todo) {
    if (Date.now() - started > TIME_BUDGET_MS) break;
    const issue = await createDemoIssue(projectKey, issueType, task);
    created.push({ key: issue.key, summary: task.summary });
  }
  const remaining = todo.length - created.length;

  return {
    ok: true,
    guidelinePage: { id: guidelines.pageId, title: guidelines.title, url: guidelines.url, created: pageCreated },
    ruleIds: guidelines.rules.map((r) => r.id),
    project: projectKey,
    issueType: issueType.name,
    tasksCreated: created,
    tasksAlreadyThere: DEMO_TASKS.length - todo.length,
    tasksRemaining: remaining,
    note: remaining
      ? `Stopped early to stay within the time limit. Run set-up-demo again to create the other ${remaining} tasks.`
      : 'Setup is complete. GuidelineGuard now uses this guideline page and project.',
  };
});
