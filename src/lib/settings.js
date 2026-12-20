// Per-site settings in the Forge Key-Value Store. A multi-product app has one
// installation for Jira and Confluence, so both see the same settings.
import { kvs } from '@forge/kvs';
import { normalizeProjectKey, resolveConfig } from './config.js';

const KEY = 'site-settings';

export async function loadSettings() {
  const value = await kvs.get(KEY);
  return value && typeof value === 'object' ? value : {};
}

export async function saveSettings({ pageId, projectKey }) {
  const current = await loadSettings();
  const next = {
    ...current,
    ...(pageId ? { pageId: String(pageId) } : {}),
    ...(normalizeProjectKey(projectKey) ? { projectKey: normalizeProjectKey(projectKey) } : {}),
    updatedAt: new Date().toISOString(),
  };
  await kvs.set(KEY, next);
  return next;
}

// The configuration to use for this invocation: saved settings first, then
// environment variables, then defaults.
export async function getSiteConfig() {
  let stored = {};
  try {
    stored = await loadSettings();
  } catch (err) {
    console.warn(`Could not read site settings (${err?.message || err}); using defaults`);
  }
  return resolveConfig(stored, process.env);
}
