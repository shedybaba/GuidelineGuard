// Runtime configuration. Values come from Forge environment variables:
//   forge variables set GUIDELINE_PAGE_ID <pageId>
//   forge variables set ANN_PROJECT_KEY ANN
export const VERDICT_PROPERTY = 'guidelineguard-verdict';

export const GG_LABELS = {
  PASS: 'gg-pass',
  FLAG: 'gg-flag',
  NEEDS_HUMAN: 'gg-needs-human',
};

export const VERDICTS = Object.keys(GG_LABELS);
export const CONFIDENCES = ['LOW', 'MEDIUM', 'HIGH'];
export const MAX_BATCH = 10;

export function getConfig(env = process.env) {
  return {
    pageId: String(env.GUIDELINE_PAGE_ID || '').trim(),
    projectKey: String(env.ANN_PROJECT_KEY || 'ANN').trim().toUpperCase(),
  };
}

// An error whose message is safe and useful to show to the agent or user.
export class UserError extends Error {}
