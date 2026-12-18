import { action } from '../lib/action.js';
import { absoluteUrl, createFooterComment } from '../lib/confluence.js';
import { loadGuidelines } from '../lib/data.js';
import { buildClarificationHtml } from '../lib/format.js';
import { normalizeRuleId } from '../lib/parseGuidelines.js';

const MAX_TEXT = 4000;

export const postClarification = action('post-clarification', async (payload) => {
  const ruleId = normalizeRuleId(payload.ruleId);
  if (!ruleId) return { error: 'ruleId must be a rule ID such as R6.' };

  const proposedText = String(payload.proposedText || '').trim();
  if (!proposedText) return { error: 'proposedText is required: the full proposed wording of the rule.' };
  if (proposedText.length > MAX_TEXT) return { error: `proposedText is too long (max ${MAX_TEXT} characters).` };
  const examples = String(payload.examples || '').trim().slice(0, MAX_TEXT);

  const guidelines = await loadGuidelines();
  const rule = guidelines.rules.find((r) => r.id === ruleId);
  if (!rule) {
    return { error: `${ruleId} is not on the guideline page. Rule IDs: ${guidelines.rules.map((r) => r.id).join(', ')}.` };
  }

  const comment = await createFooterComment(guidelines.pageId, buildClarificationHtml({
    ruleId,
    currentText: rule.text,
    proposedText,
    examples,
  }));

  const pageBase = guidelines.url ? new URL(guidelines.url).origin : null;
  return {
    ok: true,
    ruleId,
    pageId: guidelines.pageId,
    pageTitle: guidelines.title,
    commentId: comment.id ?? null,
    commentUrl: absoluteUrl(comment._links, comment._links?.base || (pageBase ? `${pageBase}/wiki` : null)) || guidelines.url,
  };
});
