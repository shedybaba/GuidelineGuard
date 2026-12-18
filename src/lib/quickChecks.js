// Deterministic rule checks. Pure functions: no API calls.
//
// Three checks are supported, each tied to a rule on the guideline page:
//   sections  - Input, Label and Rationale are all present     (default R1)
//   label     - the label is one of the allowed labels         (default R2)
//   rationale - the rationale meets a minimum word count       (default R3)
// The rule for each check is found by its wording, so the checks follow the
// guideline page; the defaults are used when no rule matches.

const DEFAULT_MIN_WORDS = 20;

const DETECTORS = {
  sections: (text) => /\binput\b/i.test(text) && /\blabel\b/i.test(text) && /\brationale\b/i.test(text)
    && /\bsections?\b/i.test(text),
  label: (text) => /\ballowed labels?\b/i.test(text),
  rationale: (text) => /\brationale\b/i.test(text) && /\bat least\s+\d+\s+words?\b/i.test(text),
};

const DEFAULT_RULES = { sections: 'R1', label: 'R2', rationale: 'R3' };

export function resolveCheckRules(rules = []) {
  const result = { sections: null, label: null, rationale: null, minWords: DEFAULT_MIN_WORDS };
  const used = new Set();
  for (const check of Object.keys(DETECTORS)) {
    const match = rules.find((r) => !used.has(r.id) && DETECTORS[check](r.text));
    if (match) {
      result[check] = match.id;
      used.add(match.id);
    }
  }
  for (const check of Object.keys(DEFAULT_RULES)) {
    const fallback = DEFAULT_RULES[check];
    if (!result[check] && rules.some((r) => r.id === fallback) && !used.has(fallback)) {
      result[check] = fallback;
      used.add(fallback);
    }
  }
  const rationaleRule = rules.find((r) => r.id === result.rationale);
  const words = rationaleRule?.text.match(/\bat least\s+(\d+)\s+words?\b/i);
  if (words) result.minWords = Number(words[1]);
  return result;
}

export function countWords(text) {
  if (!text) return 0;
  return String(text).trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

function check(ruleId, name, passed, detail) {
  return { ruleId, name, passed, detail };
}

// submission: { input, label, rationale }
// guidelines: { rules: [{ id, text }], allowedLabels: [] }
export function runQuickChecks(submission, guidelines) {
  const map = resolveCheckRules(guidelines?.rules || []);
  const allowed = guidelines?.allowedLabels || [];
  const checks = [];
  const s = submission || {};

  if (map.sections) {
    const missing = ['input', 'label', 'rationale'].filter((k) => !s[k] || !String(s[k]).trim());
    checks.push(check(
      map.sections,
      'All sections present',
      missing.length === 0,
      missing.length === 0
        ? 'Input, Label and Rationale are all present.'
        : `Missing section${missing.length > 1 ? 's' : ''}: ${missing.map(capitalize).join(', ')}.`,
    ));
  }

  if (map.label) {
    if (!s.label) {
      checks.push(check(map.label, 'Label allowed', null, 'Skipped: there is no label to check.'));
    } else if (allowed.length === 0) {
      checks.push(check(map.label, 'Label allowed', null, 'Skipped: the guideline page lists no allowed labels.'));
    } else {
      const label = String(s.label).trim().toUpperCase();
      const ok = allowed.includes(label);
      checks.push(check(
        map.label,
        'Label allowed',
        ok,
        ok
          ? `"${s.label}" is an allowed label.`
          : `"${s.label}" is not an allowed label. Allowed: ${allowed.join(', ')}.`,
      ));
    }
  }

  if (map.rationale) {
    if (!s.rationale) {
      checks.push(check(map.rationale, 'Rationale length', null, 'Skipped: there is no rationale to check.'));
    } else {
      const words = countWords(s.rationale);
      const ok = words >= map.minWords;
      checks.push(check(
        map.rationale,
        'Rationale length',
        ok,
        `${words} word${words === 1 ? '' : 's'} (minimum ${map.minWords}).`,
      ));
    }
  }

  return {
    checks,
    hardFailures: checks.filter((c) => c.passed === false).map((c) => c.ruleId),
  };
}

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}
