import { action } from '../lib/action.js';
import { VERDICT_PROPERTY } from '../lib/config.js';
import { loadGuidelines, ruleTextMap } from '../lib/data.js';
import { buildVerdictComment, nextLabels } from '../lib/format.js';
import { addComment, getIssue, setIssueProperty, setLabels } from '../lib/jira.js';
import { parseRuleList } from '../lib/parseGuidelines.js';
import { getSiteConfig } from '../lib/settings.js';
import { checkVerdictRules, parseConfidence, parseVerdict, resolveIssueKey } from '../lib/validate.js';

const MAX_EXPLANATION = 2000;

export const saveVerdict = action('save-verdict', async (payload) => {
  const config = await getSiteConfig();
  const { key, error } = resolveIssueKey(payload, config.projectKey);
  if (error) return { error };

  const verdict = parseVerdict(payload.verdict);
  if (!verdict) return { error: 'verdict must be PASS, FLAG or NEEDS_HUMAN.' };

  const confidence = parseConfidence(payload.confidence);
  if (!confidence) return { error: 'confidence must be LOW, MEDIUM or HIGH.' };

  const explanation = String(payload.explanation || '').trim();
  if (!explanation) return { error: 'explanation is required: 2 to 4 sentences on why.' };

  const { ids: ruleIds, invalid } = parseRuleList(payload.violatedRules);
  if (invalid.length) {
    return { error: `Could not read these rule IDs: ${invalid.join(', ')}. Use IDs like "R4, R5".` };
  }

  const guidelines = await loadGuidelines(config);
  const texts = ruleTextMap(guidelines);
  const ruleError = checkVerdictRules(verdict, ruleIds, Object.keys(texts));
  if (ruleError) return { error: ruleError };

  const issue = await getIssue(key, ['labels']);
  const checkedAt = new Date().toISOString();
  const property = {
    verdict,
    violatedRules: ruleIds,
    explanation: explanation.slice(0, MAX_EXPLANATION),
    confidence,
    guidelineVersion: guidelines.version,
    guidelinePageId: guidelines.pageId,
    checkedAt,
  };

  const done = [];
  try {
    await setIssueProperty(key, VERDICT_PROPERTY, property);
    done.push('verdict property');
    const labels = nextLabels(issue.fields?.labels, verdict);
    await setLabels(key, labels);
    done.push('label');
    await addComment(key, buildVerdictComment({
      verdict,
      confidence,
      rules: ruleIds.map((id) => ({ id, text: texts[id] })),
      explanation: property.explanation,
      guidelineVersion: guidelines.version,
      checkedAt,
    }));
    done.push('comment');
  } catch (err) {
    const saved = done.length ? ` Already saved: ${done.join(', ')}.` : '';
    return { error: `Could not finish saving the verdict on ${key}: ${err.message}.${saved}` };
  }

  return { ok: true, issueKey: key, verdict, violatedRules: ruleIds, confidence, guidelineVersion: guidelines.version };
});
