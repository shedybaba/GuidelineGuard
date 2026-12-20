import { action } from '../lib/action.js';
import { normalizeProjectKey } from '../lib/config.js';
import { findPagesByTitle } from '../lib/confluence.js';
import { loadGuidelinePage } from '../lib/data.js';
import { parsePageRef } from '../lib/pageRef.js';
import { getSiteConfig, saveSettings } from '../lib/settings.js';
import { requireProjectAdmin } from '../lib/setup.js';

export const setUpGuidelines = action('set-up-guidelines', async (payload) => {
  const ref = parsePageRef(payload.page);
  if (ref.error) return { error: ref.error };

  let { projectKey } = await getSiteConfig();
  if (payload.projectKey != null && String(payload.projectKey).trim() !== '') {
    projectKey = normalizeProjectKey(payload.projectKey);
    if (!projectKey) return { error: `"${payload.projectKey}" is not a valid Jira project key. Keys look like ANN.` };
  }
  await requireProjectAdmin(projectKey);

  let pageId = ref.id;
  if (ref.title) {
    const pages = await findPagesByTitle(ref.title);
    if (pages.length === 0) return { error: `No page titled "${ref.title}" was found. Give a link to the page instead.` };
    if (pages.length > 1) return { error: `More than one page is titled "${ref.title}". Give a link to the right one.` };
    pageId = String(pages[0].id);
  }

  const guidelines = await loadGuidelinePage(pageId);
  await saveSettings({ pageId: guidelines.pageId, projectKey });

  return {
    ok: true,
    guidelinePage: {
      id: guidelines.pageId,
      title: guidelines.title,
      version: guidelines.version,
      url: guidelines.url,
    },
    ruleIds: guidelines.rules.map((r) => r.id),
    allowedLabels: guidelines.allowedLabels,
    project: projectKey,
  };
});
