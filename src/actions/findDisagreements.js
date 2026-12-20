import { action } from '../lib/action.js';
import { computeDisagreements, mismatchKind } from '../lib/analysis.js';
import { loadCheckedRecords, loadGuidelines, ruleTextMap } from '../lib/data.js';
import { getComments } from '../lib/jira.js';
import { reviewerNotesFrom, ruleIdsInText } from '../lib/notes.js';
import { getSiteConfig } from '../lib/settings.js';
import { clampInt } from '../lib/validate.js';

const MAX_NOTE_LOOKUPS = 20;

// Adds the rules each reviewer named in their notes to the disputed tasks, so
// a dispute counts against the rule people argued about even when the saved
// verdict cites no rule (for example a PASS the reviewer failed).
async function addNoteRules(records, knownIds) {
  const disputed = records.filter((r) => mismatchKind(r.verdict, r.reviewerVerdict)).slice(0, MAX_NOTE_LOOKUPS);
  const notes = await Promise.all(disputed.map((r) => getComments(r.key).then(reviewerNotesFrom).catch(() => [])));
  disputed.forEach((r, i) => {
    r.noteRules = ruleIdsInText(notes[i].map((n) => n.text).join('\n'), knownIds);
  });
}

export const findDisagreements = action('find-disagreements', async (payload) => {
  const limit = clampInt(payload.limit, 5, 1, 20);
  const config = await getSiteConfig();
  const [records, guidelines] = await Promise.all([
    loadCheckedRecords({ projectKey: config.projectKey, requireReviewer: true }),
    loadGuidelines(config).catch(() => null),
  ]);

  await addNoteRules(records, guidelines ? guidelines.rules.map((r) => r.id) : null);
  const result = computeDisagreements(records, ruleTextMap(guidelines), { limit });
  if (result.totalCompared === 0) {
    return {
      ...result,
      note: 'No tasks have both a GuidelineGuard verdict and a reviewer label yet. Review some tasks first.',
    };
  }
  return result;
});
