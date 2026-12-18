// Output formatting: Jira comments, Confluence comments, dates, labels.
import { bulletList, doc, em, paragraph, strong } from './adf.js';
import { GG_LABELS } from './config.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "2026-12-19T10:22:00Z" -> "19 Dec 2026, 10:22 UTC"
export function formatUtc(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}, `
    + `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

// Replaces any existing gg-* label with the one for the new verdict.
export function nextLabels(currentLabels, verdict) {
  const ggLabels = new Set(Object.values(GG_LABELS));
  const kept = (currentLabels || []).filter((label) => !ggLabels.has(String(label).toLowerCase()));
  return [...kept, GG_LABELS[verdict]];
}

const RULES_HEADING = {
  FLAG: 'Rules violated:',
  NEEDS_HUMAN: 'Rules needing a human decision:',
};

// rules: [{ id, text }]
export function buildVerdictComment({ verdict, confidence, rules, explanation, guidelineVersion, checkedAt }) {
  const blocks = [
    paragraph(strong('GuidelineGuard verdict: '), strong(verdict), ` (confidence: ${confidence})`),
  ];
  if (rules && rules.length) {
    blocks.push(paragraph(strong(RULES_HEADING[verdict] || 'Rules:')));
    blocks.push(bulletList(rules.map((r) => [strong(`[${r.id}]`), r.text ? ` — ${r.text}` : ''])));
  } else {
    blocks.push(paragraph(strong('Rules violated: '), 'none'));
  }
  blocks.push(paragraph(strong('Why: '), explanation));
  const footer = [
    guidelineVersion != null ? `Guideline version ${guidelineVersion}` : null,
    checkedAt ? `checked ${formatUtc(checkedAt)}` : null,
  ].filter(Boolean).join(' · ');
  if (footer) blocks.push(paragraph(em(footer)));
  return doc(blocks);
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function htmlParagraphs(value) {
  return String(value)
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p>${block.split('\n').map(escapeHtml).join('<br/>')}</p>`)
    .join('');
}

// Confluence storage-format body for a proposed rule clarification.
export function buildClarificationHtml({ ruleId, currentText, proposedText, examples }) {
  const parts = [
    `<p><strong>GuidelineGuard: proposed clarification for [${escapeHtml(ruleId)}]</strong></p>`,
  ];
  if (currentText) {
    parts.push(`<p><strong>Current wording:</strong> ${escapeHtml(currentText)}</p>`);
  }
  parts.push('<p><strong>Proposed wording:</strong></p>', htmlParagraphs(proposedText));
  if (examples && String(examples).trim()) {
    parts.push('<p><strong>Examples:</strong></p>', htmlParagraphs(examples));
  }
  parts.push('<p><em>Posted by GuidelineGuard for team review. The guideline itself has not been changed.</em></p>');
  return parts.join('');
}
