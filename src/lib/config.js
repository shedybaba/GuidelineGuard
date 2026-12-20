// Runtime configuration.
//
// Each site stores its own settings (guideline page and project key), saved
// by the set-up-guidelines or set-up-demo actions. Forge environment
// variables are optional defaults for a developer's own site:
//   forge variables set GUIDELINE_PAGE_ID <pageId>
//   forge variables set ANN_PROJECT_KEY ANN
// A value saved on the site always wins over the variable.
export const VERDICT_PROPERTY = 'guidelineguard-verdict';

export const GG_LABELS = {
  PASS: 'gg-pass',
  FLAG: 'gg-flag',
  NEEDS_HUMAN: 'gg-needs-human',
};

export const VERDICTS = Object.keys(GG_LABELS);
export const CONFIDENCES = ['LOW', 'MEDIUM', 'HIGH'];
export const MAX_BATCH = 10;
export const DEFAULT_PROJECT_KEY = 'ANN';

const PROJECT_KEY = /^[A-Z][A-Z0-9_]{1,9}$/;

// Returns the project key in upper case, or null if it is not a valid Jira key.
export function normalizeProjectKey(value) {
  const key = String(value ?? '').trim().toUpperCase();
  return PROJECT_KEY.test(key) ? key : null;
}

// Combines the site's saved settings with the environment defaults.
export function resolveConfig(stored = {}, env = {}) {
  const storedPage = String(stored?.pageId ?? '').trim();
  const envPage = String(env.GUIDELINE_PAGE_ID ?? '').trim();
  const storedKey = normalizeProjectKey(stored?.projectKey);
  const envKey = normalizeProjectKey(env.ANN_PROJECT_KEY);
  return {
    pageId: storedPage || envPage,
    projectKey: storedKey || envKey || DEFAULT_PROJECT_KEY,
    source: storedPage ? 'site' : envPage ? 'environment' : 'none',
  };
}

// Environment-only view, for code that has no access to stored settings.
export function getConfig(env = process.env) {
  return resolveConfig({}, env);
}

// An error whose message is safe and useful to show to the agent or user.
export class UserError extends Error {}

export const SETUP_HINT = 'In Rovo chat, ask GuidelineGuard to "use the guidelines at <link to your guideline page>", '
  + 'or to "set up the demo in space <space key>".';
