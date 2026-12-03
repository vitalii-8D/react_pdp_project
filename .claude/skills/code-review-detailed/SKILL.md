---
name: code-review-detailed
description: Run one or more detailed, whole-codebase code-review analyses (architecture, SOLID, design patterns, complexity metrics, duplication, readability & naming, error handling, exception flow, resilience, testing). Each analysis follows its instruction file in references/ and writes a separate report to docs/analysis/<YYYY-MM-DD>/ at the repository root, plus a README.md index. Manual only, e.g. "/code-review-detailed solid duplication", "/code-review-detailed errors app/routes/posts", "/code-review-detailed all".
argument-hint: "[analysis keys or groups | all] [path or glob …]"
disable-model-invocation: true
version: 1.0.0
updated: 2026-12-03
---

# Detailed code review

Runs the requested analyses over the codebase. Each one gets its own subagent and its own report. The skill is **read-only for code**: it writes report files and nothing else. It never edits source files, never commits and never pushes.

## Bundled resources

- `references/<key>.md`: the instructions for each analysis (the checklist and the analysis-specific deliverables). They are the only source of *what* to review.
- `assets/report_template.md`: the structure every report follows (*how* to report).

## Analyses

| # | Key (= reference file and report name) | Aliases | Group |
|---|---|---|---|
| 1 | `initial-software-design-analysis` | `design`, `architecture-overview` | architecture |
| 2 | `solid-principles` | `solid` | architecture |
| 3 | `design-pattern-implementation` | `patterns` | architecture |
| 4 | `code-quality-metrics-standards` | `metrics`, `complexity` | quality |
| 5 | `code-duplication-detection` | `duplication`, `dry` | quality |
| 6 | `readability-and-naming` | `readability`, `naming` | quality |
| 7 | `error-handling-resilience` | `error-handling` | errors |
| 8 | `exception-flow-analysis` | `exception-flow`, `error-flow` | errors |
| 9 | `resilience-fault-tolerance` | `resilience` | errors |
| 10 | `testing-implementation` | `testing`, `tests` | testing |

Group keywords select every analysis in the group: `architecture`, `quality`, `errors`, `testing`, and `all` (all 10).

## Step 1: Resolve what to run

Parse the invocation arguments (`$ARGUMENTS`).

1. **Analyses.** Match each word against keys, aliases, numbers (1–10) and group keywords. Then decide:
   - Every word resolves to an analysis, a group or a path → use that selection.
   - Ask with the picker below if there are no arguments, if a word matches nothing and is not an existing path, or if the request is free text that doesn't map cleanly (e.g. "check the errors stuff and maybe naming", "review quality but not duplication"). Never guess.
2. **Scope.** Treat every argument that is an existing path or a glob matching files as scope. With no path, the scope is the **whole codebase**, meaning the project's source roots:
   - read `CLAUDE.md`, `package.json` and `react-router.config.*` (`appDirectory`, default `app/`) to find them, and include server entry files and config the source depends on;
   - exclude generated and vendored code: `node_modules`, build output, `.react-router/`, codegen output (e.g. `__generated__`), lockfiles, `docs/`, `.claude/`, `.local/`.

**Picker.** Use one `AskUserQuestion` call with four multi-select questions, one per group:

| Question header | Options |
|---|---|
| Architecture | initial design analysis · SOLID principles · design patterns |
| Quality | complexity metrics · duplication · readability & naming |
| Errors | error handling · exception flow · resilience & fault tolerance |
| Testing / all | testing implementation · ALL 10 analyses |

Combine the answers. If nothing is selected, stop and say so.

**Confirm before starting.** Print one line, e.g. `Running 3 analyses (solid-principles, code-duplication-detection, testing-implementation) on the whole codebase → docs/analysis/2026-12-03/`, then start. Don't ask again unless the selection came from free text you had to interpret; in that case confirm it with the user first.

## Step 2: Prepare the run

1. **Repository root.** Use `git rev-parse --show-toplevel`, or the current working directory if the project is not a git repo. All paths below are relative to it.
2. **Run stamp.** Take the local date and time once, at the start: `DATE=$(date +%F)` and `HHMM=$(date +%H%M)`. Every report in this run shares them.
3. **Output folder.** `docs/analysis/<DATE>/`. Create it if it's missing.
4. **Report path per analysis.** `docs/analysis/<DATE>/<HHMM>-<key>.md`. If that file somehow exists already, append `-2`, `-3`, … and never overwrite.
5. **Git context for the report header.** Record the branch, `git rev-parse --short HEAD`, and whether the tree is dirty (`git status --porcelain`).
6. **Stack lens.** Note which of these exist, so subagents can read them:
   - `CLAUDE.md` and any architecture doc it points to;
   - `.claude/instructions/react-router-ssr-practices.md`, for React Router SSR projects;
   - `package.json`.

## Step 3: Run one subagent per analysis, in parallel

Launch all subagents in **one message** (`Agent`, `subagent_type: general-purpose`), one per selected analysis, so they run concurrently. Do not run the analyses in the main session as well. Wait for every subagent to finish.

Each subagent prompt must be self-contained, because the subagent sees nothing else. Fill in this brief:

```text
You are performing ONE detailed code-review analysis and writing ONE report file.

Analysis: <key> (<title>)
Instructions (follow every checklist item and produce every deliverable it asks for):
  <repo>/.claude/skills/code-review-detailed/references/<key>.md
Report structure (follow it exactly):
  <repo>/.claude/skills/code-review-detailed/assets/report_template.md
Write the report to: <repo>/docs/analysis/<DATE>/<HHMM>-<key>.md
Report header values: date <DATE>, time <HH:MM>, scope <scope>, branch <branch>, commit <sha><dirty note>.

Scope: <whole codebase: source roots … ; excluded: …>  |  <paths / globs>
Read first for project conventions and stack: <CLAUDE.md, architecture doc, .claude/instructions/react-router-ssr-practices.md, package.json — those that exist>.

Rules:
1. Read-only. The ONLY file you may create or change is the report file above. Do not edit source, config,
   references or other reports. Do not run formatters, codegen, installs, builds that write files, or git commands that change state.
2. Read the code; don't skim names. Every finding cites exact `path:line` and the identifier. Never invent files, functions
   or numbers. If something can't be confirmed from the code, put it under "Unable to verify" with what would prove it.
   Metrics (complexity, duplication %, coverage, coupling) are estimates from reading the code unless you actually ran
   a tool. Say which. Coverage: only report a percentage if a coverage tool output exists; otherwise "no coverage data".
3. Translate the generic checklist to this stack (from CLAUDE.md and the instructions file). Examples: "database connection failure"
   becomes "backend API unreachable during an SSR loader"; "middleware" becomes route middleware or loader/action guards;
   "classes / new vs DI" becomes modules, hooks, components and where dependencies are imported. Mark items that truly
   don't apply as "N/A — <reason>" in Stack notes rather than forcing findings.
4. Importance is 1–10 per finding (9–10 critical, 7–8 high, 4–6 medium, 1–3 low). Order findings highest first. Prefer
   fewer, well-evidenced findings over many shallow ones. Group repeated instances of one problem into one finding
   that lists every location.
5. Remediation is a minimal drop-in code or config snippet that respects the project's house rules (CLAUDE.md code style,
   canonical helpers). Proposals for new modules, templates or guides go INTO the report, not into files.
6. Diagrams are Mermaid code blocks in the report.

When done, reply with ONLY these lines:
REPORT: <path>
RATING: <x/10 or n/a>
FINDINGS: <total> (critical <n>, high <n>, medium <n>, low <n>)
TOP: <F#> <importance>/10 <one line> | <F#> … | <F#> …
UNVERIFIED: <n>
```

## Step 4: Verify the reports

For each subagent result:

- Check that the report file exists, follows the template (frontmatter, Summary, Findings table) and cites `path:line` locations.
- Spot-check the two highest-importance findings by opening the cited lines. If a citation is wrong (file or line missing, or code that doesn't match), fix the report or downgrade the finding to *Unable to verify*. Note what you did in chat.
- If a subagent failed or wrote nothing, don't fabricate a report. List the analysis as failed in the index and in chat, and offer to rerun it.

## Step 5: Update the index

Write `docs/analysis/<DATE>/README.md`, even for a single analysis. If it doesn't exist, create it with the title `# Code analysis — <DATE>`. Append one section per run and never rewrite earlier sections:

```markdown
## Run <HH:MM> — <scope> — <branch>@<sha><, dirty>

| Analysis | Report | Rating | Findings (crit / high / med / low) | Top findings |
|---|---|---|---|---|
| SOLID principles | [<HHMM>-solid-principles.md](<HHMM>-solid-principles.md) | 6/10 | 9 (1 / 3 / 4 / 1) | F1 9/10 …; F2 8/10 …; F3 7/10 … |

Cross-cutting themes: <issues that show up in 2+ reports, e.g. the same god module flagged by design, SOLID and metrics. Omit for a single analysis.>
```

## Step 6: Hand back

In chat, give:

- the folder path, plus one line per report: rating, finding count, and the single most important finding;
- the cross-cutting themes, if any;
- anything that failed or was corrected in Step 4.

Do not commit the reports. Leave them for the user to review.

## Rules

- **Manual only.** Run this skill only when the user invokes it. Never start it from another skill or on your own.
- **Never modify code.** The output is the reports and `README.md` under `docs/analysis/`, nothing else.
- **Never guess the selection.** If the selection is unclear, use the picker.
- **References define *what*, the template defines *how*, and this file defines *where*.** If a reference file still contains an output-location instruction, this file wins.
