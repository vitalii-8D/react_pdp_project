---
title: <Analysis title> — code review
analysis: <analysis key, e.g. solid-principles>
date: <YYYY-MM-DD>
time: <HH:MM>
scope: <whole codebase (source roots …) | path / glob given>
branch: <branch>
commit: <short sha><, plus uncommitted changes if the tree is dirty>
instructions: .claude/skills/code-review-detailed/references/<analysis>.md
---

# <Analysis title>

## Summary

<3–5 lines: overall verdict, the one or two things that matter most.>

| Metric | Value |
|---|---|
| Overall rating | <x/10, only if the instructions ask for a rating, with a one-line justification; otherwise omit the row> |
| Findings | <total> (critical 9–10: <n> · high 7–8: <n> · medium 4–6: <n> · low 1–3: <n>) |
| Files reviewed | <n> (<source roots>) |
| Unable to verify | <n> |

## Stack notes

<How the generic checklist was read for this stack (e.g. "database connection failure" → "backend API unreachable during SSR loader"). List the checklist items that do not apply as `N/A — <reason>`.>

## Findings

| ID | Importance | Finding | Location | Effort |
|---|---|---|---|---|
| F1 | 8/10 | <one line> | `<path>:<line>` | S / M / L |

### F1 — <title> (8/10)

- **Checklist item:** <the instructions item this answers, e.g. "2. NEAR DUPLICATES">
- **Location:** `<path>:<line>` — `<identifier>` (+ other locations)
- **Evidence:** <what the code does; short excerpt if it helps>
- **Why it matters:** <concrete consequence: bug risk, change cost, user impact>
- **Remediation:** <minimal drop-in fix or config change>

```ts
// before → after, or the new helper
```

- **Effort:** <S (< 1h) / M (≤ 1 day) / L (> 1 day)> — <what the change touches>

<!-- Repeat per finding, ordered by importance (highest first). -->

## <Deliverable the instructions ask for>

<e.g. architecture / error-flow diagram (Mermaid), naming convention guide, standardized error-handling template, test improvement plan, proposed utilities module. One section per requested deliverable; omit the section if the instructions ask for none.>

## Unable to verify

| Claim | Why it can't be verified from the code | What would prove it |
|---|---|---|
| none | | |

## What is already good

<Short list of patterns worth keeping, so a refactor doesn't remove them.>
