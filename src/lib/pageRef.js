// Reads what a user typed to point at a Confluence page: a page link, a page
// ID or an exact page title.
//   https://site.atlassian.net/wiki/spaces/QA/pages/123456/Title -> { id: '123456' }
//   https://site.atlassian.net/wiki/pages/viewpage.action?pageId=123 -> { id: '123' }
//   123456 -> { id: '123456' }
//   Assistant Response Rating Guidelines v1.0 -> { title: '...' }
export function parsePageRef(input) {
  const text = String(input ?? '').trim().replace(/^[<"'“”‘’]+|[>"'“”‘’]+$/g, '').trim();
  if (!text) return { error: 'Give a link to the guideline page, its page ID, or its exact title.' };

  if (/^\d+$/.test(text)) return { id: text };

  if (/^https?:\/\//i.test(text) || /^[\w.-]+\.atlassian\.net\//i.test(text)) {
    const byPath = text.match(/\/pages\/(?:edit-v2\/|edit\/)?(\d+)(?:[/?#]|$)/);
    if (byPath) return { id: byPath[1] };
    const byQuery = text.match(/[?&]pageId=(\d+)/);
    if (byQuery) return { id: byQuery[1] };
    if (/\/wiki\/x\//.test(text)) {
      return { error: 'Short links cannot be read. Open the page and copy the full address from the browser bar.' };
    }
    return { error: 'That link is not a Confluence page link. Open the guideline page and copy the address from the browser bar.' };
  }

  if (text.length > 255) return { error: 'That is too long for a page title. Give a link to the page instead.' };
  return { title: text };
}
