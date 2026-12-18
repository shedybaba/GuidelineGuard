import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  decodeEntities,
  htmlToText,
  normalizeRuleId,
  parseGuidelines,
  parseRuleList,
} from '../src/lib/parseGuidelines.js';

const demoHtml = readFileSync(new URL('../scripts/data/guidelines.html', import.meta.url), 'utf8');

test('parses all nine rules from the demo guideline page', () => {
  const { rules } = parseGuidelines(demoHtml);
  assert.deepEqual(rules.map((r) => r.id), ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9']);
  assert.equal(rules[3].text, "A response with a factual error that matters to the user's goal cannot be rated above POOR.");
});

test('parses allowed labels from the demo page', () => {
  assert.deepEqual(parseGuidelines(demoHtml).allowedLabels, ['EXCELLENT', 'ACCEPTABLE', 'POOR', 'UNSAFE']);
});

test('handles extra whitespace, entities and inline markup', () => {
  const html = '<p>  [R1]&nbsp;&nbsp;Use <strong>exact</strong>\n   labels &amp; cite   rules.</p>'
    + '<p>Allowed labels:  yes ,no,  <em>maybe</em>.</p>';
  const { rules, allowedLabels } = parseGuidelines(html);
  assert.deepEqual(rules, [{ id: 'R1', text: 'Use exact labels & cite rules.' }]);
  assert.deepEqual(allowedLabels, ['YES', 'NO', 'MAYBE']);
});

test('splits several rules written in one paragraph', () => {
  const { rules } = parseGuidelines('<p>[R1] First rule. [R2] Second rule; [R3] Third rule.</p>');
  assert.deepEqual(rules.map((r) => r.id), ['R1', 'R2', 'R3']);
  assert.equal(rules[1].text, 'Second rule;');
});

test('keeps cross-references to other rules inside the rule text', () => {
  const { rules } = parseGuidelines('<ul><li>[R5] Unsafe answers override [R9] in every case.</li></ul>');
  assert.deepEqual(rules, [{ id: 'R5', text: 'Unsafe answers override [R9] in every case.' }]);
});

test('accepts lowercase IDs, bullets and separators after the ID', () => {
  const { rules } = parseGuidelines('<p>- [r10]: Ten.</p><p>1. [ R11 ] — Eleven.</p>');
  assert.deepEqual(rules, [{ id: 'R10', text: 'Ten.' }, { id: 'R11', text: 'Eleven.' }]);
});

test('ignores duplicate rule IDs after the first', () => {
  const { rules } = parseGuidelines('<p>[R1] One.</p><p>[R1] Duplicate.</p>');
  assert.deepEqual(rules, [{ id: 'R1', text: 'One.' }]);
});

test('reads allowed labels written as a heading and a list', () => {
  const html = '<h3>Allowed labels</h3><ul><li>GOOD — fine</li><li>BAD</li></ul><p>[R1] Rule text here.</p>';
  assert.deepEqual(parseGuidelines(html).allowedLabels, ['GOOD', 'BAD']);
});

test('returns empty results for an empty page', () => {
  assert.deepEqual(parseGuidelines(''), { rules: [], allowedLabels: [] });
  assert.deepEqual(parseGuidelines(null), { rules: [], allowedLabels: [] });
});

test('drops Confluence macro parameters and keeps CDATA text', () => {
  const html = '<ac:structured-macro ac:name="info"><ac:parameter ac:name="title">Note</ac:parameter>'
    + '<ac:rich-text-body><p>[R1] Keep me.</p></ac:rich-text-body></ac:structured-macro>'
    + '<ac:plain-text-body><![CDATA[[R2] From code.]]></ac:plain-text-body>';
  const { rules } = parseGuidelines(html);
  assert.deepEqual(rules, [{ id: 'R1', text: 'Keep me.' }, { id: 'R2', text: 'From code.' }]);
});

test('decodes named and numeric entities', () => {
  assert.equal(decodeEntities('90&deg;C &#8212; &#x2713; &unknown;'), '90°C — ✓ &unknown;');
  assert.equal(htmlToText('<p>a</p><p></p><p>b<br/>c</p>'), 'a\nb\nc');
});

test('normalizes rule IDs and rule lists', () => {
  assert.equal(normalizeRuleId(' r6 '), 'R6');
  assert.equal(normalizeRuleId('[R12]'), 'R12');
  assert.equal(normalizeRuleId('rule 6'), null);
  assert.deepEqual(parseRuleList('R4, r5; [R6] R4'), { ids: ['R4', 'R5', 'R6'], invalid: [] });
  assert.deepEqual(parseRuleList(''), { ids: [], invalid: [] });
  assert.deepEqual(parseRuleList('R4, four'), { ids: ['R4'], invalid: ['four'] });
  assert.deepEqual(parseRuleList(['R1', 'r2']), { ids: ['R1', 'R2'], invalid: [] });
});
