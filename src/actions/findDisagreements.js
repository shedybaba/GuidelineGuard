import { action } from '../lib/action.js';
import { computeDisagreements } from '../lib/analysis.js';
import { loadCheckedRecords, loadGuidelines, ruleTextMap } from '../lib/data.js';
import { getSiteConfig } from '../lib/settings.js';
import { clampInt } from '../lib/validate.js';

export const findDisagreements = action('find-disagreements', async (payload) => {
  const limit = clampInt(payload.limit, 5, 1, 20);
  const config = await getSiteConfig();
  const [records, guidelines] = await Promise.all([
    loadCheckedRecords({ projectKey: config.projectKey, requireReviewer: true }),
    loadGuidelines(config).catch(() => null),
  ]);

  const result = computeDisagreements(records, ruleTextMap(guidelines), { limit });
  if (result.totalCompared === 0) {
    return {
      ...result,
      note: 'No tasks have both a GuidelineGuard verdict and a reviewer label yet. Review some tasks first.',
    };
  }
  return result;
});
