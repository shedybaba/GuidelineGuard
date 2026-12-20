// Checks skills/guideline-review against the rovo:skill rules in the Forge
// docs and against the actions in manifest.yml.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const DIR = 'guideline-review';
const skill = readFileSync(new URL(`../skills/${DIR}/SKILL.md`, import.meta.url), 'utf8');
const manifest = readFileSync(new URL('../manifest.yml', import.meta.url), 'utf8');

function frontmatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  assert.ok(match, 'SKILL.md starts with YAML frontmatter');
  const fields = {};
  for (const line of match[1].split('\n')) {
    const field = line.match(/^([a-z-]+):\s*(.*)$/);
    if (field) fields[field[1]] = field[2].trim();
  }
  return { fields, body: match[2] };
}

const { fields, body } = frontmatter(skill);
const actionKeys = [...manifest.matchAll(/^ {4}- key: ([\w-]+)\n {6}name: .*\n {6}function: /gm)].map((m) => m[1]);
const skillModule = manifest.match(/ {2}rovo:skill:\n([\s\S]*?)\n {2}\S/);
const dependencyTools = skillModule
  ? [...skillModule[1].matchAll(/^ {10}- ([\w-]+)$/gm)].map((m) => m[1])
  : [];

test('the skill name follows the rovo:skill rules', () => {
  assert.equal(fields.name, DIR, 'name matches the directory');
  assert.match(fields.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  assert.ok(fields.name.length <= 55);
});

test('the description and compatibility are within limits', () => {
  assert.ok(fields.description.length >= 50 && fields.description.length <= 1024);
  if (fields.compatibility) assert.ok(fields.compatibility.length <= 500);
});

test('the body stays under 500 lines', () => {
  assert.ok(body.split('\n').length <= 500);
});

test('the skill module points at this directory and is given to the agent', () => {
  assert.ok(skillModule, 'manifest has a rovo:skill module');
  assert.match(skillModule[1], new RegExp(`dir: skills/${DIR}\\n`));
  assert.match(manifest, new RegExp(`skills:\\n {8}- ${skillModule[1].match(/- key: ([\w-]+)/)[1]}\\n`));
});

test('every tool the skill uses is an action of this app', () => {
  const allowed = fields['allowed-tools'].split(/\s+/);
  assert.ok(allowed.length > 0);
  for (const tool of allowed) assert.ok(actionKeys.includes(tool), `${tool} is an action`);
  for (const tool of dependencyTools) assert.ok(allowed.includes(tool), `${tool} is in allowed-tools`);
  assert.deepEqual([...dependencyTools].sort(), [...allowed].sort());
  for (const tool of allowed) assert.ok(body.includes(`\`${tool}\``), `the body explains ${tool}`);
});
