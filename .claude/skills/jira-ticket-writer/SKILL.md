---
name: jira-ticket-writer
description: Use when the user asks to draft, write, create, or file a Jira ticket, issue, story, bug report, task, sub-task, spike, or epic, to turn an idea, feature request, bug, or requirement into user stories with acceptance criteria, or to break an existing story (e.g. "AZ-209") into technical sub-tasks. Also use for Vietnamese requests such as "viết ticket", "tạo ticket", "viết user story", "tách story thành task", "tạo sub-task cho AZ-xxx". Not for editing, transitioning, or commenting on an existing Jira issue.
---

# Jira Ticket Writer

**Core principle:** each ticket type has one reader and one kind of content.

- **Story** is the business view: what the user can do, the rules, what they see, how to tell it is done. A product owner can read every line. No technical detail.
- **Subtask** is the technical overview of one slice of a Story, written by a developer after reading the Story and the codebase: layers, contract, dependencies, how to verify. Not a plan: files and steps are worked out later by `ticket-to-pr`.

A junior developer reads a ticket once and knows what to build, what not to build, and how to tell it is done. A ticket that would overwhelm them gets split.

## Ticket types

| Type | When | Parent |
|---|---|---|
| Story | A user-facing feature or behavior | Epic |
| Subtask | A technical slice of one Story | The Story (required) |
| Task | Technical work with no Story: setup, chore, refactor, spike | Epic |
| Bug | Something broken | Epic or none |

The AZ project's issue types are exactly `Epic`, `Story`, `Task`, `Subtask` (no hyphen), `Bug`, `Feature`.

## Workflow A: write a new ticket

1. **Check the input.** If the role, the goal, or the success condition is missing and cannot be reasonably inferred, ask up to 3 short questions before drafting. Otherwise draft, and list what you assumed under **Assumptions** in Context.
2. **Check what exists.** Look quickly in the repo and Jira for the feature: domain names already in use (statuses, roles), or work already done. If part of the request is already done, scope the ticket to what is left and say so in Context. This is for facts; it does not put technical detail in a Story.
3. **Pick the type** from the table above. A request for "a ticket" about a user-facing feature is a Story. A request about technical work that belongs to an existing Story is Workflow B.
4. **Size check.** Apply the split rules for that type. If any fires, split before writing.
5. **Write** each ticket with its type's template.
6. **Deliver as a draft in chat.** See "Filing in Jira".

## Workflow B: break a Story into Subtasks

Triggered by a Story key plus a request for tasks or sub-tasks ("tách AZ-209 thành sub-task").

1. **Read the Story** with the Atlassian MCP (`getJiraIssue`), plus its links and comments.
   - If the issue is typed `Task` but reads as a Story (user-facing behavior), treat it as the Story and say in the overview that it should be retyped to `Story` before Subtasks are filed. If it is a technical Task, ask before going on.
   - If its acceptance criteria are not numbered, number them `AC1…ACn` in the order they appear. Number the rows of its error table(s) `E1…En`, continuing across tables.
   - If the Story itself breaks the Story split rules (for example more than 5 ACs), say so in the overview, but do not split the Story unless asked. Still write the Subtasks.
2. **Read the codebase** for what the Story touches: the repo `CLAUDE.md`, `apps/api/README.md` (Architecture) for API work, `docs/design-system.md` for UI work, and the existing code nearest to the feature. Find what already exists (DTOs, error codes, tables, components) so Subtasks reuse it instead of re-creating it.
3. **Move technical content out of the Story.** Older Stories may contain technical detail (table names, hashing, transactions, endpoints). Carry each of those facts into the Subtask it belongs to. Do not drop any. If a fact conflicts with the codebase, carry it as an Open Question in that Subtask; do not silently change it. Do not rewrite the Story unless asked.
4. **Output an overview first:**
   - A table of Subtasks in build order: `# | Summary | Layer | Blocked by`.
   - **Codebase findings** (chat only, not filed): what already exists and what is missing, with file paths if useful. This is the place for paths; the Subtasks name things, not files.
   - An **AC coverage table**: every Story AC and error row → the Subtask(s) that cover it. Mark any AC that no Subtask covers as **Not covered** and say why (for example "design approval, not code"). Never leave an AC out of the table.
   - **Technical facts carried** (only if the Story had any): each technical fact found in the Story → the Subtask that now holds it.
   - **Design status:** if the Story adds or changes UI and has no Design and Approval section or no approved design link, say so, and put "design approved on the parent Story" in `Depends on` of every web or UI-package Subtask.
5. **Write each Subtask** in full with the Subtask template.
6. **Deliver as a draft in chat.** See "Filing in Jira".

## Split rules

**Story:** split when any is true. Cut by business slice (one flow, one role), never by technical layer.

- More than **5 acceptance-criteria scenarios** or more than **5 In Scope bullets**.
- More than one user role or more than one distinct user flow.

**Subtask / Task:** split when any is true. Cutting by layer is allowed when one layer must land first, in this order: DB migration → API (with its shared DTOs and error codes) → web.

- More than 5 Verify scenarios.
- You would estimate it at more than about 2 days for a junior developer.
- It mixes layers that can be reviewed and merged separately.

Each Subtask is worth one PR. Do not make a Subtask that only adds shared DTOs or error codes: they go in the first Subtask that uses them (usually the API one). A migration may stand alone when other Subtasks wait on it.

When splitting:

- Each ticket stands alone: its own Summary, Context (Story) or Technical Goal (Subtask/Task), and criteria. Don't write "see ticket 1".
- For any split, output a short overview first (Summary, 1–3 sentence goal, a table of children with order and dependencies), then each child in full.

## Writing style (every section)

- Short sentences, plain words. One idea per bullet.
- Define project or domain terms the first time you use them, or link to where they are defined.
- Concrete over abstract: name the screen, the message, the rule (Story); the endpoint, field, error code (Subtask).
- No section longer than about 6 bullets or 4 sentences. Longer is a split signal. Exception: `Layers & Contract` has one bullet per layer, however many layers there are.
- Never invent facts (endpoints, field names, numbers). If unknown, put it under **Assumptions** or **Open Questions**.

## Format

Write GitHub-flavored Markdown, which Jira Cloud's editor and the Atlassian MCP convert correctly. If the user says they use Jira Server/Data Center or asks for wiki markup, convert: `## H` → `h2. H`, `**b**` → `*b*`, fenced code → `{code:gherkin}...{code}`.

Every ticket starts with a metadata block, then the type's sections in order. Sections are always present, even if brief.

## Acceptance criteria (all types)

Write each criterion as a Gherkin scenario in a `gherkin` code block.

- One behavior per scenario. Use `And` / `But` for extra steps.
- `Then` states an outcome someone can observe, not implementation steps.
- Cover the main success path, then the key failure paths.
- For boundary values, use one `Scenario Outline` with an `Examples` table instead of many near-identical scenarios.
- 2–5 scenarios per ticket. More than 5 means split.
- In a Story, name each scenario with its number: `Scenario: AC1 – Set a new password`. Story ACs do not need one scenario per error row: cover the error rows with one `Scenario Outline` whose `Examples` list them.

## Template: Story

**Never in a Story:** table or column names, algorithms (hashing, tokens as data), transactions or locking, package or file paths, endpoints, HTTP status codes, error codes, library names. If a rule needs one of these to be stated, state the behavior instead ("the link works only once", not "`UPDATE … WHERE used_at IS NULL`").

Business values do belong in a Story, even when they already live in code: limits, durations, thresholds, status names, roles ("a link expires after 30 minutes", "due soon = less than 48 hours left").

````markdown
**Summary:** <imperative, under 80 characters, e.g. "Set a new password from the reset link">
**Type:** Story · **Parent:** <Epic key, or "unknown" + an Assumption> · **Priority:** <suggested> · **Labels:** <suggested>

## Context
<Why this matters: problem, background, user or business driver. 2–4 sentences.>

**Assumptions**
- ...

**Open Questions**
- <only if any; who should answer>

## User Story
As a <role>, I want <capability>, so that <benefit>.

## Scope
**In Scope** (behavior the user sees)
- ...

**Out of Scope**
- ...

## Business Rules & Edge Cases
- <rules and limits: "a link expires 30 minutes after it is sent", "only the newest link works">
- <edge cases in user terms: double submit, two tabs, no permission>
- <empty states and the copy shown: "no student yet → 'Lớp chưa có học viên.'">

## Error Cases
<Failures only: something went wrong or was refused. Empty states are not errors; they go in Business Rules.>
| # | Situation | What the user sees | Where |
|---|---|---|---|
| E1 | <e.g. link expired or already used> | <exact UI copy> | <replaces the form / under a field / banner> |

## Design and Approval
1. Design these screens and states for desktop and mobile: <list: default, loading, empty, error, success, ...>. Use the `ticket-to-design` skill with this ticket's key once it is filed, if that skill is installed; otherwise design them in the ACENZ design system and attach the link.
2. The product owner approves the design.
3. Link the design on this ticket before implementation starts.

## Acceptance Criteria
```gherkin
Scenario: AC1 – <short name>
  Given <precondition>
  When <user action>
  Then <what the user observes>
```
````

Design and Approval is always present. If the Story has no UI change, its only line is "No UI change".

## Template: Subtask

**Never in a Subtask:** a list of files to create or edit, implementation steps (including restating the layer steps from `apps/api/README.md`), code. Those come from `ticket-to-pr`'s design and plan, after the earlier Subtasks have merged. Naming an existing thing to reuse is fine and useful: "reuse the register password rules and `hashPassword`", "extend the auth service", "follow the login error-message map".

````markdown
**Summary:** <imperative, technical, under 80 characters, e.g. "Add reset-password check and reset endpoints">
**Type:** Subtask · **Parent:** <Story key> · **Priority:** <same as the Story> · **Labels:** <layer, e.g. api / web / db>

## Covers
- <Story ACs and error rows this Subtask makes true, each with its scenario name or situation so it reads without renumbering the Story: "AC1 – Set a new password", "E1 – link invalid or expired">

## Technical Goal
<1–3 sentences: what this slice delivers and why it is needed in this order.>

**Assumptions**
- ...

**Open Questions**
- <only if any, including Story facts that conflict with the codebase>

## Layers & Contract
- **DB:** <new or changed tables/columns, migration, constraints>
- **Shared:** <DTO / Zod schema names, error codes (new vs reused)>
- **API:** <method + path, request body, response body>
- **Errors:** <Story error row → HTTP status + error code, e.g. "E1 → 400 `AUTH_RESET_TOKEN_INVALID`">
- **Web:** <route, which shared schema it parses, which error code maps to which Story error row>
- **UI package:** <`@acenz/ui` components, tokens, stories added or changed>
- **Rules carried from the Story:** <technical facts that enforce a business rule, e.g. "token marked used inside the same transaction as the password update">
<Write "none" for a layer this Subtask does not touch.>

## Depends on
- <"Blocked by" a sibling Subtask, another ticket key (e.g. "AZ-59: creates the table"), or a gate ("design approved on the parent Story"); or "none">
<When the blocker is another unmerged ticket, write against the contract that ticket states and list what you assumed from it under Assumptions.>

## Out of Scope
- <work that belongs to a sibling Subtask or a follow-up>

## Verify
```gherkin
Scenario: <technical, observable: API response, stored value, rendered state>
  Given ...
  When ...
  Then ...
```
````

## Template: Task

Same as Subtask, with the metadata line `**Type:** Task · **Parent:** <Epic key, or "unknown" + an Assumption> · **Priority:** <suggested> · **Labels:** <suggested>`, and **no Covers section**. In Technical Goal, say why the work is needed now. For a spike, Verify describes the deliverable (e.g. "a written recommendation comparing options A and B is attached to the ticket") and Out of Scope includes a timebox.

## Template: Bug

````markdown
**Summary:** <what is broken, under 80 characters>
**Type:** Bug · **Priority:** <suggested> · **Labels:** <suggested>

## Context
<What is broken, who is affected, how often, since when if known.>

## Steps to Reproduce
1. ...
2. ...

## Expected vs Actual
- **Expected:** ...
- **Actual:** ... <include the exact error message or log line if given>

**Environment:** <app version, browser/OS, environment (prod/staging)>

## Acceptance Criteria
```gherkin
Scenario: <the bug no longer happens>
  Given ...
  When ...
  Then ...
```

## Edge Cases & Technical Considerations
- <suspected cause if known, related areas to regression-test, data cleanup needed>
````

## Example: one rule, two tickets

The same rule from AZ-209 (password reset), written for each reader:

- **Story, Business Rules:** "A reset link works only once. If the user submits twice or in two tabs, only the first submit changes the password."
- **Story, Error Cases:** "E1 | The link is invalid, expired, used or replaced | 'Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.' + button 'Gửi lại link' | replaces the form"
- **Subtask, Layers & Contract:** "Rules carried from the Story: mark the token used only if still unused, in the same transaction as the password update. Errors: E1 → 400 `AUTH_RESET_TOKEN_INVALID`, one code for every invalid case."

## Filing in Jira

Deliver drafts in chat. Create issues (`createJiraIssue` via the Atlassian MCP) only when the user asks to file them, and confirm the project key and issue type first.

- Story / Task / Bug: issue type `Story` / `Task` / `Bug`, parent = the Epic.
- Subtask: issue type `Subtask`, parent = the Story key. Create them in build order so `Blocked by` can name real keys; add the "Blocks" issue link between Subtasks that depend on each other, and from any other ticket named in `Depends on`.
- After filing Subtasks, number the Story's ACs in Jira only if the user agrees to that edit.

## Language

- Default: English.
- Vietnamese only when the user asks (e.g. "viết bằng tiếng Việt"): translate headings and body.
- Bilingual only when the user asks (e.g. "song ngữ", "bilingual"): headings as `English / Tiếng Việt`, and each section's body in English followed by the Vietnamese version.
- Gherkin keywords (`Scenario`, `Given`, `When`, `Then`, `And`, `But`) always stay in English, in every language mode. Only the step text is translated.
- UI copy is written as it will appear (Vietnamese for AZ), in every language mode.
- Code, field names, endpoints, and error codes are never translated.
