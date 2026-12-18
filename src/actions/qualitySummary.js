import { action } from '../lib/action.js';
import { computeQualitySummary } from '../lib/analysis.js';
import { getConfig } from '../lib/config.js';
import { loadCheckedRecords, loadGuidelines, ruleTextMap } from '../lib/data.js';
import { countIssues, jqlString } from '../lib/jira.js';
import { clampInt } from '../lib/validate.js';

export const qualitySummary = action('quality-summary', async (payload) => {
  const { projectKey } = getConfig();
  const days = payload.days == null || payload.days === '' ? null : clampInt(payload.days, null, 1, 365);
  const uncheckedJql = `project = ${jqlString(projectKey)} `
    + 'AND (labels IS EMPTY OR labels NOT IN (gg-pass, gg-flag, gg-needs-human))';

  const [records, guidelines, unchecked] = await Promise.all([
    loadCheckedRecords(),
    loadGuidelines().catch(() => null),
    countIssues(uncheckedJql).catch(() => null),
  ]);

  return {
    project: projectKey,
    ...computeQualitySummary(records, ruleTextMap(guidelines), { days }),
    notYetChecked: unchecked,
  };
});
