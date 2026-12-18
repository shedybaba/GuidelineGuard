# GuidelineGuard

**Catch bad AI training labels before they ship, using your own guidelines.**

GuidelineGuard is a Rovo agent for AI data-labeling teams. It checks annotation work in Jira against the team's labeling guidelines in Confluence, flags violations with the exact rule cited, finds the rules reviewers keep disagreeing on, and drafts clarifications for them. It runs inside Jira and Confluence, and the same tools are available to any MCP-compatible client.

> Screenshot / GIF: _add after the first deploy_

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
| **Jira issue panel** | Shows the saved verdict on each task, with a **Run quick checks** button for the code-only checks. |
| **MCP server** | All eight actions are exposed as MCP tools, for custom agents in Rovo Studio and for external MCP clients. |

Every claim GuidelineGuard makes cites a rule ID from your own guideline page. It cannot cite a rule that is not on the page: `save-verdict` rejects unknown rule IDs.

## How it works

```mermaid
flowchart TD
    U[Rovo chat / Rovo Studio agent / external MCP client] -->|natural language| A[rovo:agent GuidelineGuard]
    U -->|MCP tools| M[rovo:mcp GuidelineGuard MCP]
    A -->|calls actions| X[Forge actions]
    M --> X
    P[jira:issuePanel UI Kit] -->|resolver| X
    X --> C[Confluence REST v2: read guideline page, post footer comment]
    X --> J[Jira REST v3: read tasks, JQL search, labels, comments, issue properties]
    X --> L[Parsers and deterministic quick checks]
```

- **Rovo does the reasoning.** The agent's prompt is in [`prompts/agent-prompt.md`](prompts/agent-prompt.md). The app makes no LLM calls of its own and needs no external servers.
- **Code does the checking it can.** Rules about format (all sections present, label is allowed, minimum rationale length) are checked by plain functions in [`src/lib/quickChecks.js`](src/lib/quickChecks.js). These checks find their rule by its wording on the guideline page, so they still work if your rules are numbered differently.
- **Permissions follow the user.** API calls run as the person using the agent. Some external MCP clients cannot yet pass a user token to Forge apps (a known Rovo MCP Preview issue); only then does a call fall back to the app's own access. Actions only touch issues in the configured project and the configured guideline page.

### Forge modules and APIs used

| Module / API | Used for |
|---|---|
| `rovo:agent` | The GuidelineGuard agent, its prompt and conversation starters |
| `action` (×8) | `get-guidelines`, `get-submission`, `run-quick-checks`, `list-unchecked-tasks`, `save-verdict`, `find-disagreements`, `quality-summary`, `post-clarification` |
| `rovo:mcp` | Exposes all eight actions as MCP tools |
| `jira:issuePanel` (UI Kit) | Verdict panel on each task, with a resolver function |
| `app.compatibility` | One app across Jira (required) and Confluence (optional) |
| Jira REST API v3 | Issues, JQL search (`/search/jql`), labels, comments, issue properties |
| Confluence REST API v2 | Guideline page (storage format), footer comments |
| Forge environment variables | `GUIDELINE_PAGE_ID`, `ANN_PROJECT_KEY` |

Scopes: `read:jira-work`, `write:jira-work`, `read:page:confluence`, `write:comment:confluence`.

## Install

**Requirements:** a Jira and Confluence Cloud site with Rovo enabled.

1. Open the installation link: `<installation link — added at submission>`
2. Install on your site's **Jira** first (Jira is the app's required product), then connect it to **Confluence** on the same site.
3. Set up the guideline page and the annotation project as described below.

### Install from source

```bash
npm install -g @forge/cli@latest   # needs Node.js 22.23.4+, 24.22.1+ or 26.12.1+
forge login
npm install
forge register                     # registers your own copy and writes app.id into manifest.yml
forge deploy
forge install -p jira              # Jira first: it is the required product
forge install -p confluence        # then Confluence, on the same site
```

## Setup

GuidelineGuard needs two things on your site.

**1. A guideline page in Confluence.** Write each rule with an ID in brackets, and list the allowed labels on one line:

```
Allowed labels: EXCELLENT, ACCEPTABLE, POOR, UNSAFE

[R1] Every submission must contain three sections: Input, Label and Rationale.
[R2] The label must be one of the allowed labels, written exactly.
[R3] The rationale must be at least 20 words and must point to specific parts of the response.
...
```

**2. A Jira project (default key `ANN`) where each issue is one annotation task.** The description has three sections, `Input`, `Label` and `Rationale` (as headings, or as `Label: POOR` lines). Labels on the issue record the people involved:

- `annotator-<name>`, for example `annotator-amaka`
- `reviewer-pass` or `reviewer-fail`, the human reviewer's decision

Then point the app at the page and redeploy:

```bash
forge variables set GUIDELINE_PAGE_ID <pageId>
forge variables set ANN_PROJECT_KEY ANN       # only if your key is not ANN
forge deploy
```

### Demo data

[`scripts/seed.mjs`](scripts/seed.mjs) creates a demo guideline page and 12 annotation tasks, all original content: correct answers, a factual error a reviewer missed, unsafe advice a reviewer passed, partial answers that reviewers judge differently, and more.

1. Create a Confluence space, and a team-managed Kanban Jira project with key `ANN`.
2. Copy `.env.example` to `.env` and fill in your site, email, [API token](https://id.atlassian.com/manage-profile/security/api-tokens) and space key. `.env` stays on your machine and is git-ignored.
3. Run `npm run seed`. It is safe to re-run and prints the `forge variables set` command to use next.

On a fresh project the tasks are `ANN-1` to `ANN-12`. Their expected verdicts are in [`scripts/data/tasks.json`](scripts/data/tasks.json) under `expected`.

## Using the agent

Open Rovo chat, choose **GuidelineGuard**, and try:

- "Check ANN-6 against our guidelines"
- "Check ANN-3 and save the verdict"
- "Review all unchecked tasks"
- "Which rules cause the most disagreements?"
- "Draft a clarification for R6"
- "Give me a quality summary for this week"

## MCP setup

The `rovo:mcp` module exposes the eight actions as tools.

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

The tests use Node's built-in test runner and cover the guideline parser, the ADF-to-text converter, the section parser, every quick check, the disagreement and summary logic, the comment formats, input validation, and a run of all 12 demo tasks through the same path the app uses.

## Limitations and roadmap

- One guideline page and one project per installation, set with environment variables. Next: a settings page.
- Batch review handles 10 tasks per run, to keep each agent turn fast.
- The disagreement finder only sees tasks that have both a GuidelineGuard verdict and a reviewer label.
- Roadmap: a reusable `rovo:skill` for the review workflow, per-rule trend charts, a Confluence byline showing the rules causing the most disagreements, a Teamwork Graph connector for external labeling tools, and a Marketplace listing.

## License

[MIT](LICENSE) © 2026 Shedrack Yashim
