---
title: tailwind-gaps — implementation checklist
version: 1.0.0
updated: 2026-12-03
task: tailwind-gaps
branch: feat/tailwind-gaps
base: feat/tailwind-gaps@f456c49
inputs:
  - prompt@2026-12-03
  - docs/tasks/tailwind-gaps/001_dfa_tailwind_gaps.md@sha256:3afb657bedf3
---

## Task description

> docs/tasks/tailwind-gaps/001_dfa_tailwind_gaps.md . BE is up and running, flag if anything will be wrong with responses

## Inputs

| File | Location | Pin |
|---|---|---|
| DFA (is the design) | docs/tasks/tailwind-gaps/001_dfa_tailwind_gaps.md (tracked) | sha256:3afb657bedf3 |

## Context loaded

| Item | Status / detail |
|---|---|
| Stack | React Router 8.0.0 Framework Mode, ssr: true · React 19.2 · GraphQL via graphql-request · Tailwind 4.2 (@tailwindcss/vite) · no tests, no lint |
| Commands | npm · typecheck: `npm run typecheck` · build: `npm run build` · format: prettier (changed files only) |
| Backend | BE at localhost:3000/graphql answers 200 (checked 2026-12-03). Task has no API change. |

## Decisions & clarifications

- 2026-12-03 — name `tailwind-gaps`, stay on `feat/tailwind-gaps` (user)

## Acceptance criteria

Derived from DFA §1.2 / §12 (V1–V15).

## Backend requirements

none (DFA §6)

## Assumptions

none yet

## Steps

- [x] Steps 1–5 — name, context, practices, design (DFA approved "Proceed" 2026-12-03, sha256:3afb657bedf3), plan
- [x] Spike — `light-dark()` + `bg-surface/95` OK (compiled to color-mix), `@custom-variant dark` emits `.dark` and media forms, `px-gutter` + `:root` media override OK, lightningcss downlevels `light-dark()`
- [x] Tokens (`app.css`): light/dark pairs, `--color-chart-*`, spacing, `page-container`, `color-scheme`
- [x] Theme plumbing: `Theme` enums, `theme.server.ts`, `/theme` action (no-JS redirect via `Sec-Fetch-Dest: document`), paths/routes, root loader + `shouldRevalidate` + `useTheme`
- [x] UI: Icons, `ThemeToggle` in Header, `brand-solid` tokens, `dark:brightness-90` on post images
- [x] Charts: tokens, tooltip/legend styling, table wrappers
- [x] Responsive: Header md switch + scroll row, `lg:grid-cols-3`, analytics `lg` grids, posts filter, `min-h-dvh`, chat `dvh` height
- [x] Spacing/`@utility` migration; `cn.ts` spacing theme
- [x] Docs: CLAUDE.md, tailwind plan Phase 6
- [ ] Step 9 — commit question

## Deviations from the DFA

- Added `--color-brand-solid(-strong)` (fills with white text stay AA; `brand` is text-only and lightens in dark).
- `border-subtle` dark = slate-800 (slate-900 would vanish on `surface`).
- Added spacing names to `extendTailwindMerge` (DFA said no `cn.ts` change) so `cn('p-4','p-card')` merges.
- Added hidden `from` field + document-request redirect so the toggle works without JS (V8).
- Header: icons hidden below `lg` (Open question 1, option a); wordmark hidden under 26rem.

## Contrast (computed, OKLCH→sRGB)

Dark text on slate-900/950: foreground-subtle (slate-400) 6.8/7.7, foreground-muted..foreground ≥12; foreground-faint (slate-500) 3.7/4.2 and disabled (slate-600) 2.4 are below AA by design (placeholders/icons; the light faint/disabled steps are lower still, 2.6 / 1.5). brand (blue-400) 6.8, danger (red-400) 6.2, success (green-400) 10, warning (yellow-400) 11.4, announcement (amber-200 on amber-950) 12. focus-ring blue-500 on slate-900 4.7. Charts: blue/red diverging and blue ramp PASS dataviz validator (dark); gray `chart-muted` is a deliberate neutral.

## Validation

| Check | Result |
|---|---|
| Format (changed files) | PASS |
| Lint | N/A — no linter |
| Types | PASS |
| Build | PASS |
| API codegen drift | N/A — no GraphQL change |
| Existing tests | N/A — no test suite |
| Runtime (SSR smoke, prod build) | PASS: cookie→`<html class>` (dark/light/none), bad cookie→System, POST /theme 400 on invalid, 302 for document post, 200+Set-Cookie for fetcher, `/` 200 (BE up), no horizontal overflow at 320/375/1280, dark + System-dark screenshots OK |
| Manual, NOT RUN | Authenticated pages (posts detail, my-posts, chat, analytics dark sweep, Share modal), toggle click + network check (V5), V12 at 768/1024/1536 for header/admin nav, V13 |
| Acceptance cross-check | Partial — see NOT RUN |

## Commit

committed 2026-12-03 on feat/tailwind-gaps (base feat/tailwind-gaps@f456c49)

## Follow-ups

- `Button` `danger-solid` hover uses `bg-danger` (red-400 in dark) with white text: low contrast on hover.
- `foreground-faint`/`disabled` in dark are below AA (by design, as in light).
