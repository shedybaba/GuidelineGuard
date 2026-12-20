import { action } from '../lib/action.js';
import { computeQualitySummary } from '../lib/analysis.js';
import { loadCheckedRecords, loadGuidelines, ruleTextMap } from '../lib/data.js';
import { countIssues, jqlString } from '../lib/jira.js';
import { getSiteConfig } from '../lib/settings.js';
import { clampInt } from '../lib/validate.js';

export const qualitySummary = action('quality-summary', async (payload) => {
  const config = await getSiteConfig();
  const { projectKey } = config;
  const days = payload.days == null || payload.days === '' ? null : clampInt(payload.days, null, 1, 365);
  const uncheckedJql = `project = ${jqlString(projectKey)} `
    + 'AND (labels IS EMPTY OR labels NOT IN (gg-pass, gg-flag, gg-needs-human))';

  const [records, guidelines, unchecked] = await Promise.all([
    loadCheckedRecords({ projectKey }),
    loadGuidelines(config).catch(() => null),
    countIssues(uncheckedJql).catch(() => null),
  ]);

  return {
    project: projectKey,
    ...computeQualitySummary(records, ruleTextMap(guidelines), { days }),
    notYetChecked: unchecked,
  };
});
