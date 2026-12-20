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

export function setLabels(issueKey, labels, { userOnly = false } = {}) {
  return requestJson('jira', route`/rest/api/3/issue/${issueKey}`, {
    method: 'PUT',
    body: { fields: { labels } },
    userOnly,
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

// Returns the project, or null if it does not exist or the user cannot see it.
export function getProject(projectKey) {
  return requestJson('jira', route`/rest/api/3/project/${projectKey}`, { allow404: true, userOnly: true });
}

// True if the signed-in user administers the project (project or Jira admin).
export async function canAdministerProject(projectKey) {
  const res = await requestJson(
    'jira',
    route`/rest/api/3/mypermissions?projectKey=${projectKey}&permissions=ADMINISTER_PROJECTS,ADMINISTER`,
    { userOnly: true },
  );
  const perms = res.permissions || {};
  return Boolean(perms.ADMINISTER_PROJECTS?.havePermission || perms.ADMINISTER?.havePermission);
}

export async function getCreateIssueTypes(projectKey) {
  const res = await requestJson('jira', route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes?maxResults=50`, { userOnly: true });
  return res.issueTypes || res.values || [];
}

export function createIssue(fields) {
  return requestJson('jira', route`/rest/api/3/issue`, { method: 'POST', body: { fields }, userOnly: true });
}

export function addCommentAsUser(issueKey, adfBody) {
  return requestJson('jira', route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    body: { body: adfBody },
    userOnly: true,
  });
}

// The task's comments, oldest first (at most 50).
export async function getComments(issueKey) {
  const res = await requestJson('jira', route`/rest/api/3/issue/${issueKey}/comment?orderBy=created&maxResults=50`);
  return res.comments || [];
}
