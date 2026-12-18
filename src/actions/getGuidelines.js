import { action } from '../lib/action.js';
import { loadGuidelines } from '../lib/data.js';
import { normalizeRuleId } from '../lib/parseGuidelines.js';

export const getGuidelines = action('get-guidelines', async (payload) => {
  const guidelines = await loadGuidelines();
  let { rules } = guidelines;

  if (payload.ruleId != null && String(payload.ruleId).trim() !== '') {
    const ruleId = normalizeRuleId(payload.ruleId);
    rules = rules.filter((r) => r.id === ruleId);
    if (rules.length === 0) {
      return {
        error: `Rule "${payload.ruleId}" is not on the guideline page. `
          + `Rule IDs: ${guidelines.rules.map((r) => r.id).join(', ')}.`,
      };
    }
  }

  return {
    pageId: guidelines.pageId,
    title: guidelines.title,
    version: guidelines.version,
    url: guidelines.url,
    allowedLabels: guidelines.allowedLabels,
    rules,
  };
});
