// Loaders that combine API calls with the pure parsers.
import { SETUP_HINT, UserError, VERDICT_PROPERTY } from './config.js';
import { absoluteUrl, getPage } from './confluence.js';
import { getIssue, getIssueProperty, jqlString, searchIssues } from './jira.js';
import { ApiError } from './http.js';
import { adfToText } from './adfToText.js';
import { parseGuidelines } from './parseGuidelines.js';
import { parseSubmission, readTaskLabels } from './parseSubmission.js';
import { toRecord } from './analysis.js';
import { getSiteConfig } from './settings.js';

// Reads one Confluence page and parses it as a guideline page.
export async function loadGuidelinePage(pageId) {
  let page;
  try {
    page = await getPage(pageId);
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 403)) {
      throw new UserError(
        `The guideline page (id ${pageId}) was not found on this site, or you cannot view it. ${SETUP_HINT}`,
      );
    }
    throw err;
  }
  const parsed = parseGuidelines(page?.body?.storage?.value || '');
  if (parsed.rules.length === 0) {
    throw new UserError(
      `No rules found on the page "${page.title}". Write each rule with an ID in brackets, like "[R1] ...".`,
    );
  }
  return {
    pageId: String(page.id),
    title: page.title,
    version: page.version?.number ?? null,
    url: absoluteUrl(page._links),
    allowedLabels: parsed.allowedLabels,
    rules: parsed.rules,
  };
}

// Loads the guideline page configured for this site.
export async function loadGuidelines(config) {
  const { pageId } = config || await getSiteConfig();
  if (!pageId) {
    throw new UserError(`GuidelineGuard is not set up on this site yet. ${SETUP_HINT}`);
  }
  return loadGuidelinePage(pageId);
}

export function ruleTextMap(guidelines) {
  return Object.fromEntries((guidelines?.rules || []).map((r) => [r.id, r.text]));
}

export async function loadSubmission(issueKey) {
  const [issue, property] = await Promise.all([
    getIssue(issueKey),
    getIssueProperty(issueKey, VERDICT_PROPERTY),
  ]);
  const fields = issue.fields || {};
  const labels = fields.labels || [];
  const { annotator, reviewerVerdict, ggLabel } = readTaskLabels(labels);
  const sections = parseSubmission(adfToText(fields.description));
  return {
    issueKey: issue.key || issueKey,
    summary: fields.summary || '',
    ...sections,
    annotator,
    reviewerVerdict,
    labels,
    ggVerdict: property
      ? {
        verdict: property.verdict,
        violatedRules: property.violatedRules || [],
        confidence: property.confidence || null,
        checkedAt: property.checkedAt || null,
      }
      : (ggLabel ? { verdict: ggLabel } : null),
    property,
  };
}

// Loads every checked task in the project as an analysis record.
export async function loadCheckedRecords({ projectKey, requireReviewer = false, max = 200 }) {
  const clauses = [
    `project = ${jqlString(projectKey)}`,
    'labels in (gg-pass, gg-flag, gg-needs-human)',
  ];
  if (requireReviewer) clauses.push('labels in (reviewer-pass, reviewer-fail)');
  const issues = await searchIssues(`${clauses.join(' AND ')} ORDER BY created ASC`, {
    fields: ['summary', 'labels'],
    properties: [VERDICT_PROPERTY],
    max,
  });

  // The search normally returns the property; fetch it directly if it does not.
  const missing = issues.filter((i) => !i.properties?.[VERDICT_PROPERTY]).slice(0, 50);
  const fetched = await Promise.all(missing.map((i) => getIssueProperty(i.key, VERDICT_PROPERTY).catch(() => null)));
  const extra = new Map(missing.map((i, n) => [i.key, fetched[n]]));

  return issues.map((issue) => toRecord({
    key: issue.key,
    summary: issue.fields?.summary,
    labels: issue.fields?.labels,
    property: issue.properties?.[VERDICT_PROPERTY] || extra.get(issue.key) || null,
  }));
}
