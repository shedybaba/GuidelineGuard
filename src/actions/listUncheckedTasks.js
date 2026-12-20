import { action } from '../lib/action.js';
import { MAX_BATCH } from '../lib/config.js';
import { jqlString, searchIssues } from '../lib/jira.js';
import { getSiteConfig } from '../lib/settings.js';
import { clampInt } from '../lib/validate.js';

export const listUncheckedTasks = action('list-unchecked-tasks', async (payload) => {
  const { projectKey } = await getSiteConfig();
  const limit = clampInt(payload.limit, MAX_BATCH, 1, MAX_BATCH);
  const jql = `project = ${jqlString(projectKey)} `
    + 'AND (labels IS EMPTY OR labels NOT IN (gg-pass, gg-flag, gg-needs-human)) '
    + 'ORDER BY created ASC';

  // Ask for one extra issue to know whether more remain after this batch.
  const issues = await searchIssues(jql, { fields: ['summary'], max: limit + 1 });
  return {
    project: projectKey,
    issues: issues.slice(0, limit).map((i) => ({ key: i.key, summary: i.fields?.summary || '' })),
    moreRemaining: issues.length > limit,
  };
});
