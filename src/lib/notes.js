// Reviewer notes: the comments on a task, minus GuidelineGuard's own verdict
// comments. They show how people read the rules, which helps the agent spot
// a rule that reviewers interpret differently.
import { adfToText } from './adfToText.js';

const OWN_COMMENT = /^\s*GuidelineGuard verdict\b/i;

export function reviewerNotesFrom(comments = [], { max = 5, maxChars = 1000 } = {}) {
  const notes = comments
    .map((c) => ({
      author: c?.author?.displayName || null,
      created: c?.created || null,
      text: adfToText(c?.body).trim(),
    }))
    .filter((n) => n.text && !OWN_COMMENT.test(n.text));
  return notes.slice(-max).map((n) => ({
    ...n,
    text: n.text.length > maxChars ? `${n.text.slice(0, maxChars)}…` : n.text,
  }));
}

// Rule IDs such as R6 or [R6] named in a note, in order, without repeats.
// With knownIds, only IDs on the guideline page are kept.
export function ruleIdsInText(text, knownIds = null) {
  const found = [];
  for (const m of String(text || '').matchAll(/\bR(\d+)\b/gi)) {
    const id = `R${Number(m[1])}`;
    if (!found.includes(id) && (!knownIds || knownIds.includes(id))) found.push(id);
  }
  return found;
}
