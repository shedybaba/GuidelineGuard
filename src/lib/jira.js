// Jira REST API v3 calls.
import { route } from '@forge/api';
import { requestJson } from './http.js';

export function getIssue(issueKey, fields = ['summary', 'description', 'labels']) {
  return requestJson('jira', route`/rest/api/3/issue/${issueKey}?fields=${fields.join(',')}`);
}

export async function getIssueProperty(issueKey, propertyKey) {
  const res = await requestJson('jira', route`/rest/api/3/issue/${issueKey}/properties/${propertyKey}`, { allow404: true });
  return res ? res.value ?? null : null;
}

export function setIssueProperty(issueKey, propertyKey, value) {
  return requestJson('jira', route`/rest/api/3/issue/${issueKey}/properties/${propertyKey}`, {
    method: 'PUT',
    body: value,
  });
}

export function setLabels(issueKey, labels) {
  return requestJson('jira', route`/rest/api/3/issue/${issueKey}`, {
    method: 'PUT',
    body: { fields: { labels } },
  });
}

export function addComment(issueKey, adfBody) {
  return requestJson('jira', route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    body: { body: adfBody },
  });
}

// Runs a JQL search with token pagination. Returns up to `max` issues.
export async function searchIssues(jql, { fields = ['summary', 'labels'], properties = [], max = 100 } = {}) {
  const issues = [];
  let nextPageToken;
  while (issues.length < max) {
    const body = { jql, fields, maxResults: Math.min(100, max - issues.length) };
    if (properties.length) body.properties = properties;
    if (nextPageToken) body.nextPageToken = nextPageToken;
    const page = await requestJson('jira', route`/rest/api/3/search/jql`, { method: 'POST', body });
    issues.push(...(page.issues || []));
    nextPageToken = page.nextPageToken;
    if (!nextPageToken || page.isLast || !(page.issues || []).length) break;
  }
  return issues.slice(0, max);
}

export async function countIssues(jql) {
  const res = await requestJson('jira', route`/rest/api/3/search/approximate-count`, {
    method: 'POST',
    body: { jql },
  });
  return typeof res.count === 'number' ? res.count : null;
}

// Builds a JQL string literal.
export function jqlString(value) {
  return `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}
