import { action } from '../lib/action.js';
import { loadGuidelines, loadSubmission } from '../lib/data.js';
import { runQuickChecks as check } from '../lib/quickChecks.js';
import { getSiteConfig } from '../lib/settings.js';
import { resolveIssueKey } from '../lib/validate.js';

export async function quickChecksFor(issueKey, config) {
  const [guidelines, submission] = await Promise.all([loadGuidelines(config), loadSubmission(issueKey)]);
  const result = check(submission, guidelines);
  return { issueKey, guidelineVersion: guidelines.version, ...result };
}

export const runQuickChecks = action('run-quick-checks', async (payload) => {
  const config = await getSiteConfig();
  const { key, error } = resolveIssueKey(payload, config.projectKey);
  if (error) return { error };
  return quickChecksFor(key, config);
});
