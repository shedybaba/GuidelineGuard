// Splits an annotation task's text into its Input, Label and Rationale sections.
//
// A section header is a line holding only the section name ("Rationale"), or
// the name followed by a colon ("Label: ACCEPTABLE"). Markdown headings and
// bold markers around the name are allowed.

const HEADER = /^\s*(?:#{1,6}\s+)?[*_]{0,2}\s*(input|label|rationale)\s*[*_]{0,2}\s*(:)?\s*[*_]{0,2}\s*(.*)$/i;

function matchHeader(line) {
  const m = line.match(HEADER);
  if (!m) return null;
  const hasColon = Boolean(m[2]);
  const rest = m[3].trim();
  if (!hasColon && rest !== '') return null;
  return { name: m[1].toLowerCase(), rest };
}

function clean(lines) {
  const text = lines.join('\n').trim();
  return text === '' ? null : text;
}

function cleanLabel(text) {
  if (!text) return null;
  const first = text.split('\n').map((l) => l.trim()).find(Boolean);
  if (!first) return null;
  const label = first.replace(/^[*_`"'“‘\s]+|[*_`"'”’.\s]+$/g, '');
  return label === '' ? null : label;
}

export function parseSubmission(text) {
  const sections = { input: null, label: null, rationale: null };
  const buffers = { input: [], label: [], rationale: [] };
  const found = new Set();
  let current = null;

  for (const line of String(text || '').split('\n')) {
    const header = matchHeader(line);
    if (header && !found.has(header.name)) {
      current = header.name;
      found.add(current);
      if (header.rest) buffers[current].push(header.rest);
      continue;
    }
    if (current) buffers[current].push(line);
  }

  sections.input = clean(buffers.input);
  sections.rationale = clean(buffers.rationale);
  sections.label = cleanLabel(clean(buffers.label));
  return sections;
}

// Reads the people-related labels on an issue.
export function readTaskLabels(labels = []) {
  let annotator = null;
  let reviewerVerdict = null;
  let ggLabel = null;
  for (const raw of labels) {
    const label = String(raw).toLowerCase();
    if (label.startsWith('annotator-') && !annotator) annotator = raw.slice('annotator-'.length);
    else if (label === 'reviewer-pass') reviewerVerdict = 'PASS';
    else if (label === 'reviewer-fail') reviewerVerdict = 'FAIL';
    else if (label === 'gg-pass') ggLabel = 'PASS';
    else if (label === 'gg-flag') ggLabel = 'FLAG';
    else if (label === 'gg-needs-human') ggLabel = 'NEEDS_HUMAN';
  }
  return { annotator, reviewerVerdict, ggLabel };
}
