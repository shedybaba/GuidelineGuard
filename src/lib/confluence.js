// Confluence REST API v2 calls.
import { route } from '@forge/api';
import { requestJson } from './http.js';

export function getPage(pageId) {
  return requestJson('confluence', route`/wiki/api/v2/pages/${pageId}?body-format=storage`);
}

export function createFooterComment(pageId, storageHtml) {
  return requestJson('confluence', route`/wiki/api/v2/footer-comments`, {
    method: 'POST',
    body: { pageId: String(pageId), body: { representation: 'storage', value: storageHtml } },
  });
}

export function absoluteUrl(links, base) {
  const webui = links?.webui;
  if (!webui) return null;
  if (/^https?:\/\//.test(webui)) return webui;
  const root = base || links?.base;
  return root ? `${root.replace(/\/$/, '')}${webui}` : webui;
}

// Finds current pages with exactly this title, optionally within one space.
export async function findPagesByTitle(title, { spaceId, limit = 5 } = {}) {
  const res = spaceId
    ? await requestJson('confluence', route`/wiki/api/v2/pages?title=${title}&space-id=${spaceId}&status=current&limit=${limit}`)
    : await requestJson('confluence', route`/wiki/api/v2/pages?title=${title}&status=current&limit=${limit}`);
  return res.results || [];
}

export async function getSpaceByKey(spaceKey) {
  const res = await requestJson('confluence', route`/wiki/api/v2/spaces?keys=${spaceKey}`, { userOnly: true });
  return res.results?.[0] || null;
}

export function createPage({ spaceId, title, storageHtml }) {
  return requestJson('confluence', route`/wiki/api/v2/pages`, {
    method: 'POST',
    userOnly: true,
    body: { spaceId: String(spaceId), status: 'current', title, body: { representation: 'storage', value: storageHtml } },
  });
}
