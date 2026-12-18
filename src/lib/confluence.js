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
