import { action } from '../lib/action.js';
import { loadSubmission } from '../lib/data.js';
import { getSiteConfig } from '../lib/settings.js';
import { resolveIssueKey } from '../lib/validate.js';

export const getSubmission = action('get-submission', async (payload) => {
  const { key, error } = resolveIssueKey(payload, (await getSiteConfig()).projectKey);
  if (error) return { error };

  const s = await loadSubmission(key);
  return {
    issueKey: s.issueKey,
    summary: s.summary,
    input: s.input,
    label: s.label,
    rationale: s.rationale,
    annotator: s.annotator,
    reviewerVerdict: s.reviewerVerdict,
    ggVerdict: s.ggVerdict,
  };
});
