// Backend for the Jira issue panel. The issue always comes from the panel's
// own context, never from the frontend payload.
import ResolverModule from '@forge/resolver';
import { quickChecksFor } from './actions/runQuickChecks.js';
import { SETUP_HINT, UserError, VERDICT_PROPERTY } from './lib/config.js';
import { loadGuidelines, ruleTextMap } from './lib/data.js';
import { formatUtc } from './lib/format.js';
import { ApiError } from './lib/http.js';
import { getIssueProperty } from './lib/jira.js';
import { getSiteConfig } from './lib/settings.js';

// The Forge bundler resolves the default export to the class; plain Node
// (used by local checks) returns the CommonJS module object instead.
const Resolver = ResolverModule.default ?? ResolverModule;
const resolver = new Resolver();

function panelIssue(context, config) {
  const issueKey = context?.extension?.issue?.key;
  const projectKey = context?.extension?.project?.key || String(issueKey || '').split('-')[0];
  return { issueKey, inProject: projectKey === config.projectKey };
}

function errorMessage(err) {
  if (err instanceof UserError || err instanceof ApiError) return err.message;
  console.error(err);
  return 'Something went wrong. Check the app logs with "forge logs".';
}

resolver.define('getPanelData', async ({ context }) => {
  const config = await getSiteConfig();
  const { projectKey } = config;
  const { issueKey, inProject } = panelIssue(context, config);
  if (!issueKey) return { error: 'This panel only works on a Jira issue.' };
  const configured = Boolean(config.pageId);
  const setupHint = configured ? null : SETUP_HINT;
  if (!inProject) return { issueKey, inProject: false, projectKey, configured, setupHint };

  try {
    const property = await getIssueProperty(issueKey, VERDICT_PROPERTY);
    let rules = [];
    let warning = null;
    if (property?.violatedRules?.length) {
      try {
        const texts = ruleTextMap(await loadGuidelines(config));
        rules = property.violatedRules.map((id) => ({ id, text: texts[id] || null }));
      } catch (err) {
        rules = property.violatedRules.map((id) => ({ id, text: null }));
        warning = `Could not load rule text: ${errorMessage(err)}`;
      }
    }
    return {
      issueKey,
      inProject: true,
      projectKey,
      configured,
      setupHint,
      verdict: property
        ? {
          verdict: property.verdict,
          confidence: property.confidence,
          explanation: property.explanation,
          rules,
          guidelineVersion: property.guidelineVersion ?? null,
          checkedAtText: property.checkedAt ? formatUtc(property.checkedAt) : null,
        }
        : null,
      warning,
    };
  } catch (err) {
    return { issueKey, error: errorMessage(err) };
  }
});

resolver.define('runQuickChecks', async ({ context }) => {
  try {
    const config = await getSiteConfig();
    const { issueKey, inProject } = panelIssue(context, config);
    if (!issueKey || !inProject) return { error: 'Quick checks only run on annotation tasks.' };
    return await quickChecksFor(issueKey, config);
  } catch (err) {
    return { error: errorMessage(err) };
  }
});

export const handler = resolver.getDefinitions();
