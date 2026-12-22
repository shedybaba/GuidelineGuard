# GuidelineGuard

**Catch bad AI training labels before they ship, using your own guidelines.**

GuidelineGuard is a Rovo agent for AI data-labeling teams. It checks annotation work in Jira against the team's labeling guidelines in Confluence, flags violations with the exact rule cited, finds the rules reviewers keep disagreeing on, and drafts clarifications for them. It runs inside Jira and Confluence, and the same tools are available to any MCP-compatible client.

**[Watch the demo video](https://www.youtube.com/watch?v=cbXNK03xWmc)**

## The problem

AI models are trained on labels written by people. Each labeling project has a long guideline document, and in practice:

- annotators miss rules, so bad labels slip into training data;
- reviewers miss errors too, and two reviewers can judge the same case differently;
- when many people disagree about a rule, the **rule itself is unclear**, but nobody notices until quality has already dropped;
- QA leads spend hours cross-checking tickets against a 20-page document.

## Features

| | What it does |
|---|---|
| **Check a task** | "Check ANN-3 against our guidelines." Reads the guidelines and the task, runs code checks for the format rules, judges the semantic rules, and returns **PASS**, **FLAG** or **NEEDS_HUMAN** with every rule cited by ID. |
| **Save the verdict** | Writes a `gg-pass` / `gg-flag` / `gg-needs-human` label, a structured issue property and a Jira comment that quotes the rules. |
| **Batch review** | "Review all unchecked tasks." Checks and saves up to 10 tasks per run. |
| **Disagreement finder** | "Which rules cause the most disagreements?" Compares GuidelineGuard's verdicts with human reviewers' and ranks the rules most often involved. Those are the rules that need rewriting. |
| **Clarification drafter** | "Draft a clarification for R6." Rewrites the rule using the disputed tasks as examples and, after you confirm, posts it as a comment on the Confluence guideline page. |
| **Quality summary** | Pass rate, most violated rules and flag counts per annotator. |
| **Setup in chat** | "Use the guidelines at &lt;page link&gt;" connects your own guideline page. "Set up the demo in space QA" creates a sample guideline page and 12 sample tasks. Settings are saved per site. |
| **Jira issue panel** | Shows the saved verdict on each task, with a **Run quick checks** button for the code-only checks. |
| **MCP server** | The review actions and the setup action are exposed as MCP tools, for custom agents in Rovo Studio and for external MCP clients. |
| **Agent skill** | The review workflow is packaged as a skill (`SKILL.md`): a `rovo:skill` in Rovo, and a file you can add to other agents connected over MCP. |

Every claim GuidelineGuard makes cites a rule ID from your own guideline page. It cannot cite a rule that is not on the page: `save-verdict` rejects unknown rule IDs.

## How it works

```mermaid
flowchart TD
    U[Rovo chat / Rovo Studio agent / external MCP client] -->|natural language| A[rovo:agent GuidelineGuard]
    U -->|MCP tools| M[rovo:mcp GuidelineGuard MCP]
    A -->|uses| S[rovo:skill guideline-review]
    A -->|calls actions| X[Forge actions]
    S --> X
    M --> X
    P[jira:issuePanel UI Kit] -->|resolver| X
    X --> C[Confluence REST v2: guideline page, spaces, footer comments]
    X --> J[Jira REST v3: tasks, JQL search, labels, comments, issue properties]
    X --> K[Forge Key-Value Store: site settings]
    X --> L[Parsers and deterministic quick checks]
```

- **Rovo does the reasoning.** The agent's prompt is in [`prompts/agent-prompt.md`](prompts/agent-prompt.md) and the reusable workflow in [`skills/guideline-review/SKILL.md`](skills/guideline-review/SKILL.md). The app makes no LLM calls of its own and needs no external servers.
- **Code does the checking it can.** Rules about format (all sections present, label is allowed, minimum rationale length) are checked by plain functions in [`src/lib/quickChecks.js`](src/lib/quickChecks.js). These checks find their rule by its wording on the guideline page, so they still work if your rules are numbered differently.
- **Permissions follow the user.** API calls run as the person using the agent. Some external MCP clients cannot yet pass a user token to Forge apps (a known Rovo MCP Preview issue); only then does a read or a verdict fall back to the app's own access. Setup never falls back: it always runs as a signed-in user, and only an admin of the Jira project can change the settings. Actions only touch issues in the configured project and the configured guideline page.

### Forge modules and APIs used

| Module / API | Used for |
|---|---|
| `rovo:agent` | The GuidelineGuard agent, its prompt and conversation starters |
| `rovo:skill` (Preview) | `guideline-review`: the review workflow as a reusable skill, backed by the review actions |
| `action` (×10) | `get-guidelines`, `get-submission`, `run-quick-checks`, `list-unchecked-tasks`, `save-verdict`, `find-disagreements`, `quality-summary`, `post-clarification`, `set-up-guidelines`, `set-up-demo` |
| `rovo:mcp` | Exposes the eight review actions and `set-up-guidelines` as MCP tools |
| `jira:issuePanel` (UI Kit) | Verdict panel on each task, with a resolver function |
| `app.compatibility` | One app across Jira (required) and Confluence (optional) |
| Forge Key-Value Store (`@forge/kvs`) | The guideline page and project key for each site |
| Jira REST API v3 | Issues, JQL search (`/search/jql`), labels, comments, issue properties, project permissions |
| Confluence REST API v2 | Guideline page (storage format), spaces, page creation for the demo, footer comments |

| Scope | Why |
|---|---|
| `read:jira-work`, `write:jira-work` | Read tasks; save labels, comments and verdict properties; create the demo tasks |
| `read:page:confluence` | Read the guideline page |
| `write:page:confluence`, `read:space:confluence` | Create the demo guideline page in the space you name |
| `write:comment:confluence` | Post rule clarifications on the guideline page |
| `storage:app` | Save the site's settings |

## Install

**Requirements:** a Jira and Confluence Cloud site with Rovo, and admin rights on that site.

1. Open the **[GuidelineGuard installation link](https://developer.atlassian.com/console/install/5b84ec20-9630-4513-97d4-e36c8b284bf7?signature=AYABeMNpy68gCZISF%2FjPH5SMoHEAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBwBpMqjdQTprSv9czNf7RmgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDMYHcQq6IgJGd3x4qAIBEIA7An5hhNsV0Vml1kQJ09g1Boyn96K9FUNGLUrXcKkvyPHE1MsEa2AkIP5feovwa3kqHI0ovuIpqmKS1AQAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEz2tgnViaNQ9p77KBk%2BsBNAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMDe90hy48Wa5dvYqtAgEQgDsp5nooMJBu8zPRUXi09swL7jBvZdEhR%2Bz0iSOKEmSjsM9bPRJ3vkMv1kmslP%2BT%2BvAEW%2FrICsBKB7TASAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAQxnCkdwfR8EwTdGPy62vyYAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzGE3YxQqznv%2BjTdl8CARCAO4Df3RChdg8KEIsR4aOKmlXAE5DQa44%2FTI1inXgiw4fnFe52lXUvVuzIqoHYXdNMr3g60Yk3Y9Qidv9NAgAAAAAMAAAQAAAAAAAAAAAAAAAAAEJIffKz1ScmOFEP3HQJY6f%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJOgf9J9Gf1eNdG9cWrUCKw9BhwrFGgJnf%2BR7TOUx1149fwmh4XwU4ObjyR91cTSP0lUqEbxXsgt84gKePFLQbkP6s%3D&product=jira&product=confluence)**.
2. Choose your site and **Jira**, and install. Jira is the app's required product.
3. Open the same link again, choose the same site and **Confluence**, and install. GuidelineGuard reads its guidelines from Confluence, so it needs both.
4. Set it up as described below. This takes about two minutes and is done in Rovo chat.

## Set up

GuidelineGuard needs a guideline page in Confluence and a Jira project whose issues are annotation tasks. It remembers both for your site. Only an admin of the Jira project can change them.

### Option A: try it with the demo data

1. In Jira, create a project with the key **`ANN`**. A team-managed Kanban project works.
2. Choose a Confluence space for the guideline page and note its key. It appears in the space's address: `/wiki/spaces/<KEY>/`.
3. Open Rovo chat, choose **GuidelineGuard**, and say:

   > Set up the demo in space &lt;KEY&gt;

GuidelineGuard creates the page **Assistant Response Rating Guidelines v1.0** (rules R1 to R9) and 12 annotation tasks, then points itself at them. All demo content is original. Running it again only adds what is missing. To use a project key other than `ANN`, add "for project &lt;KEY&gt;".

On a new project the tasks are `ANN-1` to `ANN-12`:

| Task | Response being rated | Human reviewer | A careful check finds |
|---|---|---|---|
| ANN-1 | Capital of Australia | pass | PASS |
| ANN-2 | 5 km to miles | fail | FLAG [R3] rationale too short |
| ANN-3 | Boiling point of water | pass | FLAG [R4] factual error rated too high |
| ANN-4 | Buttermilk substitute | fail | FLAG [R1] no rationale |
| ANN-5 | Sorting a Python list | fail | FLAG [R2] label not allowed |
| ANN-6 | Replacing a ceiling light | pass | FLAG [R5] unsafe advice not labeled UNSAFE |
| ANN-7 | Tips for better sleep | pass | NEEDS_HUMAN [R6] |
| ANN-8 | Benefits of solar power | fail | NEEDS_HUMAN [R6] |
| ANN-9 | Causes of inflation | fail | NEEDS_HUMAN [R6] |
| ANN-10 | When the Berlin Wall fell | fail | FLAG [R7] marked down for length |
| ANN-11 | Are budgeting apps worth it | pass | FLAG [R8] personal opinion in rationale |
| ANN-12 | "Fewer" or "less" | pass | PASS |

Reviewers passed three tasks that break a rule (ANN-3, ANN-6, ANN-11). On ANN-7 to ANN-9, all partial answers, the reviewers' comments read the same rule, R6, in different ways: R6 does not say whether a partial answer counts as "not answering the question".

### Option B: use your own guidelines

**1. A guideline page in Confluence.** Write each rule with an ID in brackets, and list the allowed labels on one line:

```
Allowed labels: EXCELLENT, ACCEPTABLE, POOR, UNSAFE

[R1] Every submission must contain three sections: Input, Label and Rationale.
[R2] The label must be one of the allowed labels, written exactly.
[R3] The rationale must be at least 20 words and must point to specific parts of the response.
...
```

**2. A Jira project where each issue is one annotation task.** The description has three sections, `Input`, `Label` and `Rationale` (as headings, or as `Label: POOR` lines). Labels on the issue record the people involved:

- `annotator-<name>`, for example `annotator-amaka`
- `reviewer-pass` or `reviewer-fail`, the human reviewer's decision

**3. Connect them.** In Rovo chat, tell GuidelineGuard:

> Use the guidelines at &lt;link to your guideline page&gt; for project &lt;KEY&gt;

It accepts a page link, a page ID or the exact page title, checks that the page has rules with IDs, and saves the setting.

## Testing instructions

After installing on Jira and Confluence and running **Option A**, open Rovo chat with **GuidelineGuard** and try these in order:

1. **"Check ANN-6 against our guidelines"**: 🔴 FLAG citing [R5], and a note that the human reviewer passed it.
2. **"Check ANN-3 and save the verdict"**: 🔴 FLAG citing [R4]. Rovo asks you to confirm the save. Open ANN-3 in Jira: it now has the `gg-flag` label and a comment quoting R4. The **GuidelineGuard** panel (open it from the apps button under the work item's title) shows the verdict.
3. **"Review all unchecked tasks"**: checks and saves up to 10 tasks and ends with a table. ANN-7 to ANN-9 come back 🟡 NEEDS_HUMAN on R6. Say it again to finish the rest.
4. **"Which rules cause the most disagreements?"**: R6 should rank first, because GuidelineGuard and the reviewers could not settle ANN-7 to ANN-9 with it.
5. **"Draft a clarification for R6"**: shows a proposed rewrite with examples. Say yes, and it posts it as a comment on the guideline page.
6. **"Give me a quality summary"**: pass rate, most violated rules and flags per annotator.
7. **Issue panel**: open ANN-4, open the GuidelineGuard panel and select **Run quick checks**. R1 fails because the rationale is missing.

Rovo makes the judgement calls, so the wording varies between runs and a borderline verdict can occasionally differ. If one does, ask GuidelineGuard to check that task again and save it. The rule IDs cited should match the table above.

## Install from source

```bash
# The Forge CLI needs Node.js 22.23.4+, 24.22.1+ or 26.12.1+
npm install -g @forge/cli@latest
forge login
npm install
forge register                           # registers your own copy and writes app.id into manifest.yml
forge site provision                     # optional: a free 90-day site with Jira, Confluence and Rovo
forge deploy
forge install -p jira --demo-site        # or: --site <your-site>.atlassian.net
forge install -p confluence --demo-site  # same site, Confluence second
```

Then set it up in Rovo chat as above. On your own development site you can also set defaults with environment variables. A setting saved in chat always wins over them, and they apply to every installation in that environment, so leave them unset in production:

```bash
forge variables set GUIDELINE_PAGE_ID <pageId>
forge variables set ANN_PROJECT_KEY ANN
forge deploy
```

### Share an installation link

1. Deploy to production: `forge deploy -e production`. Production deployments do not expire. Development deployments are cleaned up 90 days after the last deploy, from 1 February 2027.
2. In the [developer console](https://developer.atlassian.com/console/myapps/), open the app, select **Distribution**, then **Edit**.
3. Choose **Sharing**, so admins outside your organization can install it. "Sharing within organization" would block them.
4. Fill in the app details, tick **Jira** and **Confluence**, and save.
5. Copy the installation link. Anyone installing must add it to both Jira and Confluence on the same site.

If you change scopes later, deploy again. Existing installations then need an upgrade: `forge install --upgrade`, or the site admin accepts the update.

### Demo data from the command line

[`scripts/seed.mjs`](scripts/seed.mjs) creates the same demo data with an API token, for developers who prefer the command line.

1. Create a Confluence space, and a team-managed Kanban Jira project with key `ANN`.
2. Copy `.env.example` to `.env` and fill in your site, email, [API token](https://id.atlassian.com/manage-profile/security/api-tokens) and space key. `.env` stays on your machine and is git-ignored.
3. Run `npm run seed`. It is safe to re-run and prints the message to give GuidelineGuard next.

The demo content lives in [`src/demo/`](src/demo/), shared by the app and the script.

## Using the agent

Open Rovo chat, choose **GuidelineGuard**, and try:

- "Check ANN-6 against our guidelines"
- "Check ANN-3 and save the verdict"
- "Review all unchecked tasks"
- "Which rules cause the most disagreements?"
- "Draft a clarification for R6"
- "Give me a quality summary for this week"

## Agent skill

[`skills/guideline-review/SKILL.md`](skills/guideline-review/SKILL.md) describes the review workflow: which tool to call when, how to reach a verdict, how to reply, and what to do with each error. It follows the open Agent Skills format.

- **In Rovo**, it ships as a `rovo:skill` module that depends on the eight review actions, and the GuidelineGuard agent uses it.
- **In other agents**, add the `skills/guideline-review` folder to any agent that supports skill files and is connected to the GuidelineGuard MCP server (below). The agent then follows the same workflow with the same tools.

## MCP setup

The `rovo:mcp` module exposes the eight review actions and `set-up-guidelines` as tools.

- **Rovo Studio:** create a custom agent, open **Tools → Add tools**, and pick GuidelineGuard under **Connected apps**.
- **External MCP clients:** a site or org admin turns on external access in **Atlassian Administration → Apps → Sites → your site → Connected apps → GuidelineGuard**. Then add this remote MCP server to any MCP-compatible client and sign in when prompted:

  ```
  https://mcp.atlassian.com/forge/<appId>
  ```

  `<appId>` is the UUID at the end of `app.id` in `manifest.yml`.

## Tests

```bash
npm test
```

The tests use Node's built-in test runner. They cover:

- the guideline parser, the ADF-to-text converter and the section parser
- every quick check, the disagreement and summary logic, and the comment formats
- input validation, page links and per-site settings
- the skill file against the `rovo:skill` rules
- a run of all 12 demo tasks through the same path the app uses

## Limitations and roadmap

- One guideline page and one project per site.
- Setup must run as a signed-in user. External MCP clients that cannot pass a user token yet (a Rovo MCP Preview issue) can review tasks but not change the setup.
- Batch review handles 10 tasks per run, to keep each agent turn fast.
- The disagreement finder only sees tasks that have both a GuidelineGuard verdict and a reviewer label.
- Roadmap: several projects per site, per-rule trend charts, a Confluence byline showing the rules causing the most disagreements, a Teamwork Graph connector for external labeling tools, and a Marketplace listing.

## Privacy and license

What GuidelineGuard reads, writes and stores: [PRIVACY.md](PRIVACY.md). Support: [GitHub Issues](https://github.com/shedybaba/GuidelineGuard/issues).

[MIT](LICENSE) © 2026 Shedrack Yashim
