// Product API requests (Jira and Confluence).
//
// Requests run as the invoking user, so GuidelineGuard can only read and
// change what that user could. Some external MCP clients cannot yet supply a
// user token for Forge apps (a known Rovo MCP Preview issue, see the Forge
// docs), and asUser() then fails before anything is sent. Only in that case
// does the request fall back to the app's own identity.
import api from '@forge/api';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function productMethod(product) {
  return product === 'jira' ? 'requestJira' : 'requestConfluence';
}

async function send(product, path, options) {
  const method = productMethod(product);
  try {
    const res = await api.asUser()[method](path, options);
    if (res.status !== 401) return res;
    console.warn(`asUser ${product} request returned 401; retrying as the app`);
  } catch (err) {
    console.warn(`asUser ${product} request failed (${err?.name || 'Error'}: ${err?.message}); retrying as the app`);
  }
  return api.asApp()[method](path, options);
}

function shorten(text, max = 300) {
  const oneLine = String(text || '').replace(/\s+/g, ' ').trim();
  return oneLine.length > max ? `${oneLine.slice(0, max)}…` : oneLine;
}

function errorDetail(body) {
  try {
    const json = JSON.parse(body);
    const messages = [
      ...(json.errorMessages || []),
      ...Object.values(json.errors || {}),
      json.message,
      ...(Array.isArray(json.errors) ? json.errors.map((e) => e.title || e.detail) : []),
    ].filter((m) => typeof m === 'string' && m);
    if (messages.length) return shorten(messages.join('; '));
  } catch {
    // not JSON
  }
  return shorten(body);
}

// Sends a request and returns the parsed JSON body ({} for empty bodies).
// With allow404, a 404 returns null instead of throwing.
export async function requestJson(product, path, { method = 'GET', body, allow404 = false } = {}) {
  const options = { method, headers: { Accept: 'application/json' } };
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  const res = await send(product, path, options);
  if (allow404 && res.status === 404) return null;
  const raw = await res.text();
  if (!res.ok) {
    const name = product === 'jira' ? 'Jira' : 'Confluence';
    throw new ApiError(`${name} returned ${res.status}: ${errorDetail(raw) || res.statusText || 'request failed'}`, res.status);
  }
  return raw ? JSON.parse(raw) : {};
}
