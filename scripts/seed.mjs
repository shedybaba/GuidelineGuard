// Creates the GuidelineGuard demo data on your Atlassian site from your own
// machine, using an API token:
//   1. the Confluence guideline page, from src/demo/guidelines.js
//   2. the 12 Jira annotation tasks, from src/demo/tasks.js
//
// The app can do the same without a token: ask GuidelineGuard in Rovo chat to
// "set up the demo in space <key>". This script is for developers who want to
// seed a site from the command line.
//
// Runs with Node 22.12+. Reads credentials from .env at the project root (see
// .env.example). Safe to re-run: a page or task whose title already exists is
// skipped.
//
// Before running, create the Confluence space and the Jira project (key ANN,
// team-managed Kanban) by hand.
//
// Usage: npm run seed
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEMO_GUIDELINES_HTML, DEMO_PAGE_TITLE as PAGE_TITLE } from '../src/demo/guidelines.js';
import { buildReviewerComment, buildTaskDescription, buildTaskLabels } from '../src/demo/taskAdf.js';
import { DEMO_TASKS } from '../src/demo/tasks.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function loadEnv() {
  const file = join(root, '.env');
  if (!existsSync(file)) {
    throw new Error('No .env file found. Copy .env.example to .env and fill it in.');
  }
  process.loadEnvFile(file);
  const required = ['ATLASSIAN_SITE', 'ATLASSIAN_EMAIL', 'ATLASSIAN_API_TOKEN', 'CONFLUENCE_SPACE_KEY'];
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length) throw new Error(`Missing in .env: ${missing.join(', ')}`);
  let site = process.env.ATLASSIAN_SITE.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//.test(site)) site = `https://${site}`;
  return {
    site,
    auth: `Basic ${Buffer.from(`${process.env.ATLASSIAN_EMAIL.trim()}:${process.env.ATLASSIAN_API_TOKEN.trim()}`).toString('base64')}`,
    spaceKey: process.env.CONFLUENCE_SPACE_KEY.trim(),
    projectKey: (process.env.JIRA_PROJECT_KEY || 'ANN').trim().toUpperCase(),
    issueType: (process.env.JIRA_ISSUE_TYPE || 'Task').trim(),
  };
}

async function call(env, method, path, body) {
  const res = await fetch(`${env.site}${path}`, {
    method,
    headers: {
      Authorization: env.auth,
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`${method} ${path} failed with ${res.status}: ${text.slice(0, 500)}`);
  }
  return text ? JSON.parse(text) : {};
}

async function seedGuidelinePage(env) {
  const spaces = await call(env, 'GET', `/wiki/api/v2/spaces?keys=${encodeURIComponent(env.spaceKey)}`);
  const space = spaces.results?.[0];
  if (!space) throw new Error(`Confluence space "${env.spaceKey}" not found. Create it first.`);

  const existing = await call(
    env,
    'GET',
    `/wiki/api/v2/pages?space-id=${space.id}&title=${encodeURIComponent(PAGE_TITLE)}&status=current`,
  );
  if (existing.results?.length) {
    const page = existing.results[0];
    console.log(`✓ Guideline page already exists (id ${page.id}), skipping.`);
    return page.id;
  }

  const page = await call(env, 'POST', '/wiki/api/v2/pages', {
    spaceId: space.id,
    status: 'current',
    title: PAGE_TITLE,
    body: { representation: 'storage', value: DEMO_GUIDELINES_HTML },
  });
  console.log(`✓ Created guideline page "${PAGE_TITLE}" (id ${page.id}).`);
  return page.id;
}

async function existingSummaries(env) {
  const summaries = new Set();
  let nextPageToken;
  do {
    const page = await call(env, 'POST', '/rest/api/3/search/jql', {
      jql: `project = "${env.projectKey}" ORDER BY created ASC`,
      fields: ['summary'],
      maxResults: 100,
      ...(nextPageToken ? { nextPageToken } : {}),
    });
    for (const issue of page.issues || []) summaries.add(issue.fields.summary);
    nextPageToken = page.isLast ? undefined : page.nextPageToken;
  } while (nextPageToken);
  return summaries;
}

async function seedTasks(env) {
  const tasks = DEMO_TASKS;
  const existing = await existingSummaries(env);
  let created = 0;
  // Created one at a time, in order, so a fresh project gets ANN-1 to ANN-12.
  for (const task of tasks) {
    if (existing.has(task.summary)) {
      console.log(`  · "${task.summary}" already exists, skipping.`);
      continue;
    }
    const issue = await call(env, 'POST', '/rest/api/3/issue', {
      fields: {
        project: { key: env.projectKey },
        issuetype: { name: env.issueType },
        summary: task.summary,
        description: buildTaskDescription(task),
        labels: buildTaskLabels(task),
      },
    });
    const comment = buildReviewerComment(task);
    if (comment) await call(env, 'POST', `/rest/api/3/issue/${issue.key}/comment`, { body: comment });
    console.log(`  ✓ ${issue.key}  ${task.summary}`);
    created += 1;
  }
  console.log(`✓ Jira tasks: ${created} created, ${tasks.length - created} already there.`);
}

async function main() {
  const env = loadEnv();
  console.log(`Seeding ${env.site} (space ${env.spaceKey}, project ${env.projectKey})\n`);
  const pageId = await seedGuidelinePage(env);
  await seedTasks(env);
  const projectPart = env.projectKey !== 'ANN' ? ` for project ${env.projectKey}` : '';
  console.log('\nNext, point the app at the guideline page. In Rovo chat, ask GuidelineGuard:');
  console.log(`  Use the guidelines at page ${pageId}${projectPart}`);
  console.log('Or, on your own development site only, set it as a default and redeploy:');
  console.log(`  forge variables set GUIDELINE_PAGE_ID ${pageId}`);
  if (env.projectKey !== 'ANN') console.log(`  forge variables set ANN_PROJECT_KEY ${env.projectKey}`);
  console.log('  forge deploy');
}

main().catch((err) => {
  console.error(`\n✗ ${err.message}`);
  process.exitCode = 1;
});
