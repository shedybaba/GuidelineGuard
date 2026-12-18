// Parses a Confluence guideline page (storage format) into rules and labels.
//
// Rules are written with an ID in brackets: "[R4] A response with ...".
// Allowed labels are listed on one line: "Allowed labels: A, B, C".

const ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  deg: '°',
};

export function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === '#') {
      const num = code[1] === 'x' || code[1] === 'X'
        ? parseInt(code.slice(2), 16)
        : parseInt(code.slice(1), 10);
      return Number.isFinite(num) ? String.fromCodePoint(num) : match;
    }
    const named = ENTITIES[code.toLowerCase()];
    return named ?? match;
  });
}

export function htmlToText(html) {
  if (!html) return '';
  const text = String(html)
    // CDATA (code macros) keeps its line breaks; its text is escaped so it is not read as tags.
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (_, body) => body
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\r?\n/g, '<br/>'))
    // Raw line breaks in HTML source are only whitespace.
    .replace(/\s*[\r\n]+\s*/g, ' ')
    .replace(/<ac:parameter\b[^>]*>[\s\S]*?<\/ac:parameter>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<(p|div|li|h[1-6]|tr|blockquote|pre|ul|ol|table)\b[^>]*>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr|blockquote|pre|ul|ol|table)>/gi, '\n')
    .replace(/<\/(td|th)>/gi, ' | ')
    .replace(/<[^>]+>/g, '');
  return decodeEntities(text)
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').replace(/\s*\|\s*$/, '').trim())
    .filter(Boolean)
    .join('\n');
}

const MARKER = /\[\s*(R\d+)\s*\]/gi;
const HAS_MARKER = /\[\s*R\d+\s*\]/i;
const BULLET_PREFIX = /^(?:[-*•·]|\d+[.)])?\s*$/;
const SENTENCE_END = /[.;!?]\s*$/;

// Splits one line into rule segments. A marker starts a new rule when it opens
// the line (after an optional bullet) or, once a rule has started on this
// line, when it follows the end of a sentence. Other markers, such as
// "see [R4]", stay part of the rule text.
function ruleSegments(line) {
  const markers = [...line.matchAll(MARKER)];
  const starts = [];
  for (const m of markers) {
    const before = line.slice(0, m.index);
    const opensLine = BULLET_PREFIX.test(before);
    const afterSentence = starts.length > 0 && SENTENCE_END.test(before);
    if (opensLine || afterSentence) starts.push(m);
  }
  return starts.map((m, i) => {
    const end = i + 1 < starts.length ? starts[i + 1].index : line.length;
    const text = line
      .slice(m.index + m[0].length, end)
      .replace(/^[\s:.\-–—]+/, '')
      .trim();
    return { id: m[1].toUpperCase(), text };
  });
}

function splitLabels(list) {
  return [
    ...new Set(
      list
        .split(/,|;|\/|\||\bor\b|\band\b/i)
        .map((label) => label.replace(/[.*`"“”']/g, '').trim().toUpperCase())
        .filter(Boolean),
    ),
  ];
}

function findAllowedLabels(lines) {
  for (let i = 0; i < lines.length; i += 1) {
    const inline = lines[i].match(/^\s*allowed labels?\s*[:：]\s*(.+)$/i);
    if (inline) return splitLabels(inline[1]);

    // "Allowed labels" as a heading, followed by one label per line.
    if (/^\s*allowed labels?\s*[:：]?\s*$/i.test(lines[i])) {
      const labels = [];
      for (let j = i + 1; j < lines.length && labels.length < 12; j += 1) {
        const candidate = lines[j].replace(/^(?:[-*•·]|\d+[.)])\s*/, '').trim();
        const head = candidate.split(/\s[-–—:]\s/)[0].trim();
        if (!head || HAS_MARKER.test(candidate) || head.split(/\s+/).length > 3) break;
        labels.push(...splitLabels(head));
      }
      return [...new Set(labels)];
    }
  }
  return [];
}

export function parseGuidelines(storageHtml) {
  const lines = htmlToText(storageHtml).split('\n');
  const rules = [];
  const seen = new Set();
  for (const line of lines) {
    for (const rule of ruleSegments(line)) {
      if (!rule.text || seen.has(rule.id)) continue;
      seen.add(rule.id);
      rules.push(rule);
    }
  }
  return { rules, allowedLabels: findAllowedLabels(lines) };
}

export function normalizeRuleId(value) {
  if (value == null) return null;
  const m = String(value).match(/^\s*\[?\s*(r\d+)\s*\]?\s*$/i);
  return m ? m[1].toUpperCase() : null;
}

// "R4, r5; [R6]" -> ["R4", "R5", "R6"]. Unrecognised parts are returned separately.
export function parseRuleList(value) {
  const ids = [];
  const invalid = [];
  if (value == null) return { ids, invalid };
  const parts = Array.isArray(value) ? value : String(value).split(/[,;\s]+/);
  for (const part of parts) {
    if (!String(part).trim()) continue;
    const id = normalizeRuleId(part);
    if (id) {
      if (!ids.includes(id)) ids.push(id);
    } else {
      invalid.push(String(part).trim());
    }
  }
  return { ids, invalid };
}
