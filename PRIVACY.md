# GuidelineGuard privacy policy

Last updated: 20 December 2026

GuidelineGuard is a Forge app for Atlassian Jira and Confluence, made by Shedrack Yashim. It checks AI data-labeling tasks in Jira against a team's labeling guidelines in Confluence.

## What the app reads

- The Confluence page you choose as your labeling guidelines.
- Jira work items in the project you set up: their summary, description, labels and comments, and the verdict GuidelineGuard saved on them.
- Your permissions on that project, to make sure only its admins can change the app's settings.

## What the app writes

Only when you ask it to, in Rovo chat or in the Jira issue panel:

- a `gg-pass`, `gg-flag` or `gg-needs-human` label, a verdict stored as an issue property, and a comment on the Jira work item;
- a comment on the guideline page with a proposed rule clarification;
- a sample guideline page and sample work items, if you ask for the demo data.

The app acts as the person using it, so it can only see and change what that person can. Some external MCP clients cannot yet pass a user's identity to Forge apps. Only in that case does a read or a saved verdict use the app's own access, and it stays limited to the project and guideline page you set up. Changing the settings or creating demo data always requires a signed-in user.

## What the app stores

For each site, the app stores two settings in Atlassian's Forge storage: the guideline page ID and the Jira project key. Verdicts are stored in Jira, on the work items themselves. The app keeps no copies of your pages, work items or comments, and stores no personal data of its own.

## Where your data goes

Nowhere outside Atlassian. The app runs on Atlassian Forge, makes no calls to external servers, and has no analytics or tracking. Its AI reasoning is done by Atlassian Rovo, under your agreements with Atlassian. Data residency follows your site's settings.

## Removing data

Uninstalling the app removes its stored settings, subject to Atlassian's retention period for Forge app data. The labels, verdicts and comments it wrote stay in Jira and Confluence like any other content, and you can delete them there.

## Contact

Questions or requests: open an issue at https://github.com/shedybaba/GuidelineGuard/issues
