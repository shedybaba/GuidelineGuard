import { action } from '../lib/action.js';
import { getConfig } from '../lib/config.js';
import { loadGuidelines, loadSubmission } from '../lib/data.js';
import { runQuickChecks as check } from '../lib/quickChecks.js';
import { resolveIssueKey } from '../lib/validate.js';

export async function quickChecksFor(issueKey) {
  const [guidelines, submission] = await Promise.all([loadGuidelines(), loadSubmission(issueKey)]);
  const result = check(submission, guidelines);
  return { issueKey, guidelineVersion: guidelines.version, ...result };
}

export const runQuickChecks = action('run-quick-checks', async (payload) => {
  const { key, error } = resolveIssueKey(payload, getConfig().projectKey);
  if (error) return { error };
  return quickChecksFor(key);
});
