import { action } from '../lib/action.js';
import { loadSubmission } from '../lib/data.js';
import { getComments } from '../lib/jira.js';
import { reviewerNotesFrom } from '../lib/notes.js';
import { getSiteConfig } from '../lib/settings.js';
import { resolveIssueKey } from '../lib/validate.js';

export const getSubmission = action('get-submission', async (payload) => {
  const { key, error } = resolveIssueKey(payload, (await getSiteConfig()).projectKey);
  if (error) return { error };

  // Notes are helpful context; a task still loads if they cannot be read.
  const [s, comments] = await Promise.all([
    loadSubmission(key),
    getComments(key).catch((err) => {
      console.warn(`Could not read comments on ${key}: ${err?.message || err}`);
      return [];
    }),
  ]);
  return {
    issueKey: s.issueKey,
    summary: s.summary,
    input: s.input,
    label: s.label,
    rationale: s.rationale,
    annotator: s.annotator,
    reviewerVerdict: s.reviewerVerdict,
    reviewerNotes: reviewerNotesFrom(comments),
    ggVerdict: s.ggVerdict,
  };
});
