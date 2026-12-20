// Per-site configuration and the inputs the setup actions accept.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeProjectKey, resolveConfig } from '../src/lib/config.js';
import { parsePageRef } from '../src/lib/pageRef.js';

test('reads page IDs from Confluence links', () => {
  const cases = {
    'https://acme.atlassian.net/wiki/spaces/QA/pages/123456/Assistant+Response+Rating+Guidelines': '123456',
    'https://acme.atlassian.net/wiki/spaces/QA/pages/123456': '123456',
    'https://acme.atlassian.net/wiki/spaces/QA/pages/edit-v2/98765': '98765',
    'https://acme.atlassian.net/wiki/pages/viewpage.action?pageId=4242': '4242',
    'acme.atlassian.net/wiki/spaces/QA/pages/777/Title': '777',
    '<https://acme.atlassian.net/wiki/spaces/QA/pages/55/Title>': '55',
    '  123456  ': '123456',
  };
  for (const [input, id] of Object.entries(cases)) {
    assert.deepEqual(parsePageRef(input), { id }, input);
  }
});

test('treats other text as an exact page title', () => {
  assert.deepEqual(
    parsePageRef('Assistant Response Rating Guidelines v1.0'),
    { title: 'Assistant Response Rating Guidelines v1.0' },
  );
  assert.deepEqual(parsePageRef('"Labeling rules"'), { title: 'Labeling rules' });
});

test('explains links and input it cannot use', () => {
  assert.match(parsePageRef('').error, /link to the guideline page/);
  assert.match(parsePageRef(null).error, /link to the guideline page/);
  assert.match(parsePageRef('https://acme.atlassian.net/wiki/x/AbCdEf').error, /Short links/);
  assert.match(parsePageRef('https://example.com/some/page').error, /not a Confluence page link/);
  assert.match(parsePageRef('x'.repeat(300)).error, /too long/);
});

test('validates Jira project keys', () => {
  assert.equal(normalizeProjectKey('ann'), 'ANN');
  assert.equal(normalizeProjectKey(' QA_2 '), 'QA_2');
  assert.equal(normalizeProjectKey('A'), null);
  assert.equal(normalizeProjectKey('1ABC'), null);
  assert.equal(normalizeProjectKey('ANN/../X'), null);
  assert.equal(normalizeProjectKey(''), null);
  assert.equal(normalizeProjectKey(undefined), null);
});

test('settings saved on the site win over environment variables', () => {
  const env = { GUIDELINE_PAGE_ID: '111', ANN_PROJECT_KEY: 'ENV' };
  assert.deepEqual(resolveConfig({ pageId: '222', projectKey: 'qa' }, env), { pageId: '222', projectKey: 'QA', source: 'site' });
  assert.deepEqual(resolveConfig({}, env), { pageId: '111', projectKey: 'ENV', source: 'environment' });
  assert.deepEqual(resolveConfig({ projectKey: 'bad key' }, {}), { pageId: '', projectKey: 'ANN', source: 'none' });
  assert.deepEqual(resolveConfig(null, {}), { pageId: '', projectKey: 'ANN', source: 'none' });
});
