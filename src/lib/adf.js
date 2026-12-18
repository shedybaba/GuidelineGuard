// Small builders for Atlassian Document Format (ADF) documents.

export function text(value, marks) {
  const node = { type: 'text', text: String(value) };
  if (marks && marks.length) node.marks = marks.map((type) => ({ type }));
  return node;
}

export const strong = (value) => text(value, ['strong']);
export const em = (value) => text(value, ['em']);

function inlines(parts) {
  return parts
    .flat()
    .filter((part) => part != null && part !== '')
    .map((part) => (typeof part === 'string' ? text(part) : part))
    .filter((node) => node.type !== 'text' || node.text !== '');
}

export function paragraph(...parts) {
  const content = inlines(parts);
  return content.length ? { type: 'paragraph', content } : { type: 'paragraph' };
}

export function heading(level, value) {
  return { type: 'heading', attrs: { level }, content: inlines([value]) };
}

export function bulletList(items) {
  return {
    type: 'bulletList',
    content: items.map((item) => ({
      type: 'listItem',
      content: [paragraph(...(Array.isArray(item) ? item : [item]))],
    })),
  };
}

export function orderedList(items) {
  return {
    type: 'orderedList',
    attrs: { order: 1 },
    content: items.map((item) => ({
      type: 'listItem',
      content: [paragraph(...(Array.isArray(item) ? item : [item]))],
    })),
  };
}

export function codeBlock(value, language) {
  const node = { type: 'codeBlock', content: [text(value)] };
  if (language) node.attrs = { language };
  return node;
}

export function doc(...content) {
  return { type: 'doc', version: 1, content: content.flat().filter(Boolean) };
}
