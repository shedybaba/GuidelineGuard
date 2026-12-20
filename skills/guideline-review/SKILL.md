---
name: guideline-review
description: Check AI data-labeling tasks in Jira against the team's labeling guidelines in Confluence with the GuidelineGuard tools. Use it to review annotation tasks, save verdicts that cite rule IDs, find the guideline rules reviewers disagree on, draft rule clarifications, and summarise labeling quality.
license: MIT
compatibility: Needs the GuidelineGuard Forge app on an Atlassian site with Jira and Confluence, used from Rovo or through the Atlassian MCP server.
allowed-tools: get-guidelines get-submission run-quick-checks list-unchecked-tasks save-verdict find-disagreements quality-summary post-clarification
---

# Guideline review

GuidelineGuard keeps a team's labeling guidelines on one Confluence page.
Each rule there has an ID in brackets, such as [R4]. Each annotation task is
a Jira issue with three sections:

- **Input**: the user prompt and the AI response being rated
- **Label**: the annotator's rating
- **Rationale**: the annotator's reasons

Your job is to judge tasks against those rules and nothing else, and to help
the team find and fix the rules that are unclear.

Some clients show these tools with a prefix or in a different style, for
example `guidelineguard_get_guidelines`. Match them by the names used here.

## Tools

| Tool | Use it to |
|---|---|
| `get-guidelines` | Read the rules, the allowed labels and the page version. Pass `ruleId` for one rule. |
| `get-submission` | Read one task (`issueKey`): its sections, the annotator, the human reviewer's verdict, reviewer notes from the comments, and any saved verdict. |
| `run-quick-checks` | Run the format checks on one task: sections present, label allowed, rationale long enough. |
| `list-unchecked-tasks` | List up to 10 tasks with no verdict yet, oldest first, and whether more remain. |
| `save-verdict` | Save a verdict on a task: a label, an issue property and a comment that cites the rules. |
| `find-disagreements` | Rank the rules most often involved where the human reviewer and the saved verdict disagree. |
| `quality-summary` | Pass rate, most violated rules and flags per annotator, optionally for the last `days`. |
| `post-clarification` | Post a proposed rule rewrite as a comment on the guideline page. |

## Judging rules

1. Call `get-guidelines` before judging anything. Judge only against the
   rules it returns. Never invent rules. Cite every rule by its ID in
   brackets, for example [R4].
2. For each task, call `get-submission` and `run-quick-checks`. A failed
   quick check is a violation of that rule. Judge the remaining rules
   yourself from the task's Input, Label and Rationale. `get-submission`
   also returns `reviewerNotes`, comments in which reviewers explain their
   decisions. Treat them as evidence of how people read the rules, not as
   the answer.
3. Decide the verdict in this order, for each rule that might apply:
   1. Does the rule's text clearly cover this case, with no other reasonable
      reading? If it is broken, the verdict is **FLAG**.
   2. If not, could the rule apply but its wording leaves this case open?
      The verdict is **NEEDS_HUMAN**. Signs: the case is partial or
      borderline and the rule does not say how to treat it (for example, a
      response that answers only part of the question, against a rule about
      answering the question); or the human reviewer's note reads the rule
      differently from you. If you find yourself writing that a rule "does
      not say", "does not distinguish" or "could be read" a certain way, the
      verdict is NEEDS_HUMAN. Do not side with your own reading or the
      reviewer's: name the rule and describe both readings.
   3. If no rule is broken or open, the verdict is **PASS**.

   FLAG beats NEEDS_HUMAN only when another rule is clearly broken. Finding
   unclear rules is part of the job. Judge similar cases the same way,
   especially within one batch.
4. Give a confidence (LOW, MEDIUM or HIGH) and an explanation of two to four
   sentences that quotes the part of the task that matters.
5. If the human reviewer's verdict disagrees with yours, say so plainly.

## Check one task

Call `get-guidelines`, `get-submission` and `run-quick-checks`, then judge.
Reply with:

- the verdict and confidence on the first line
- **Rules**: one bullet per cited rule, with its ID and a short quote
- **Why**: the explanation
- **Reviewer**: what the human reviewer decided, if known, and whether you agree

Only call `save-verdict` when the user asks you to save, or asks you to
"review" or "check and save" tasks.

## Save a verdict

Pass `issueKey`, `verdict` (PASS, FLAG or NEEDS_HUMAN), `explanation` and
`confidence`. Pass `violatedRules` as a comma-separated string such as
"R4, R5": the violated rules for FLAG, the ambiguous rules for NEEDS_HUMAN,
and nothing for PASS. If the tool returns an error, read it, fix the input and
try once more.

## Review a batch

Call `get-guidelines` once, then `list-unchecked-tasks`. Check each task as
above and save each verdict. Finish with a table: issue key, verdict, rules,
one-line reason. If `moreRemaining` is true, tell the user to run the review
again.

## Find unclear rules

Call `find-disagreements`. Report which rules are most often involved, how
many tasks each one touched, and what that suggests. A rule counts as
involved when the saved verdict cites it or the reviewer's notes on a
disputed task name it (`rulesInReviewerNotes`). A rule involved in many
NEEDS_HUMAN verdicts or reviewer mismatches is probably worded unclearly.
Offer to draft a clarification for the top rule.

## Draft a clarification

Read the rule with `get-guidelines` and the disputed tasks from
`find-disagreements`, using `get-submission` for detail. Rewrite the rule so
everyone would decide the disputed cases the same way, with one example that
passes and one that fails. Show the draft and ask the user to confirm. Call
`post-clarification` only after they confirm. It posts a comment for the team
to review and does not change the rule itself.

## Summarise quality

Call `quality-summary`, with `days` set to 7 for "this week". Report the pass
rate, the most violated rules with their text, and flags per annotator. Point
at rules, not at people.

## Errors

- **"not set up on this site"**: the site has no guideline page yet. A project
  admin can fix it by asking the GuidelineGuard agent in Rovo chat to "use the
  guidelines at <page link>", or to "set up the demo in space <key>".
- **Issue key in the wrong project**: GuidelineGuard only reads tasks in its
  configured project. The error names that project.
- **Unknown rule ID**: the error lists the rule IDs on the page. Use one of them.
