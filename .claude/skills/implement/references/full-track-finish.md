# implement — full-track finish (Steps 7–9)

Read at Step 7 of a full-track run. Steps 7a–7d, 7f, the output rules, the commit question and the commit protocol are in `SKILL.md`. This file adds the full-track checks, the artifacts and the report.

## Step 7 — the rest of the checks

Run them after 7a–7d (and 7f, if the user agreed). Record every row in the checklist's *Validation* table. Tick Step 7 only when every row is PASS, N/A, or a justified `NOT RUN — <reason>`.

| # | Check | How |
|---|---|---|
| 7e | **API codegen drift** | Only if the project generates API clients / types and a contract or operation changed. Run codegen again and confirm the generated output didn't change (`git diff --stat` or a hash before and after). No codegen → `N/A` |
| 7g | **Runtime (SSR smoke)** | Optional; run when cheap. Check that the backend API from the project's env answers (short `curl` with a timeout). If it does: start the dev server in the background on the port from config / env and wait for its ready log. Then `curl -s -o /dev/null -w '%{http_code}'` each affected URL: public → 200; protected as anonymous → redirect to login; missing record → 404. Check the server log for error and warning lines only (grep them; never read the whole log), then stop the server. If the user wants it and a browser-automation tool is available, also check hydration and console errors. Backend down or server won't start → `NOT RUN — <reason>` |
| 7h | **Acceptance cross-check** | For each AC, name the file(s) / symbol(s) that satisfy it, or write `NOT MET` + why (including `BLOCKED — BR#`). An AC you can't point at code for isn't met |
| 7i | **Best-practices self-review** | Re-read the whole diff against the instructions' §3 checklist, the rules loaded in Step 3 and the house rules. Every §3 item the diff touches must hold. Also check: pending / empty / error states present; links and redirects built the project's way (URL helpers); the project's styling and shared-component conventions followed |
| 7j | **Cross-cutting sync** | Every item in the design's cross-cutting list (`design.md` §10, or the checklist's list when a DFA is the design) is actually done |
| 7k | **Design conformance** | Compare the final diff (`git diff --stat <base>` plus untracked files, then the content) with the design. List every deviation: planned but not done, done but not planned, or done differently (URL, operation, field, component, file). None → `none`. Never silently change the design or the code to hide one |

## Step 8 — Impact summary + backend handoff

Only after Step 7 is green: the set of changed modules isn't final until then.

**8a. `docs/tasks/<name>/impact_summary.md`**, from [`../assets/impact_summary.md`](../assets/impact_summary.md). Build it from the **actual** diff against the base (tracked changes plus new files), not from the plan. Name every module exactly, including ones only touched (route config, shared fragment / type, layout, middleware, shared component). If 7k found deviations, ask with `AskUserQuestion` how to resolve each: **update the design / change the code / accept and document**. Don't edit a DFA without that answer.

**8b. `docs/tasks/<name>/be_handoff.md`**, from [`../assets/be_handoff.md`](../assets/be_handoff.md). It is written from the frontend's perspective and never prescribes the backend implementation. Copy the operations the frontend sends from the **final code**, not from the design. If no backend change is needed, still create it, with `No backend changes required.` and the *Operations the frontend sends* section.

Both files get frontmatter with `version`, `updated`, and `inputs:` pinned to the design (`design.md@<version>`, or the DFA as `<path>@sha256:<12 chars>`) and to the branch state (`feature/<name>`, base `<base>@<short-sha>`, `uncommitted`).

**✅** Tick Step 8, then close out the checklist: every box ticked or annotated, final `version` bump.

## Step 9 — Hand back

Report:

```
IMPLEMENT: <name>
  Branch .......... feature/<name> (from <base>@<sha>) · uncommitted · not pushed
  Artifacts ....... docs/tasks/<name>/implementation_checklist.md@x.y.z  (<n>/<n> ticked)
                    docs/tasks/<name>/NNN_dfa_<feature>.md  (or design.md@x.y.z when there was no DFA)
                    docs/tasks/<name>/impact_summary.md@x.y.z
                    docs/tasks/<name>/be_handoff.md@x.y.z  (<n> backend requirements | no backend changes)
  Inputs .......... <n> files (<n> copied into inputs/)
  ACs ............. <n>/<n> met  (list any NOT MET / BLOCKED — BR#)
  Design deviations <none | n — see impact_summary.md; resolution: <design updated | code changed | accepted>>
  Validation ...... format · lint · types · build · API codegen · tests · SSR smoke · AC cross-check · review · design conformance — each PASS | N/A | NOT RUN (<why>) | DEVIATIONS
  Tests ........... no new tests written<, or: written at the user's request — list>
  Assumptions ..... <list or none>
  Open questions .. <list or none>
  Follow-ups ...... <list or none>
  Manual check .... <the 3–5 most important flows from impact_summary.md's regression list>
```

Then ask the commit question (`SKILL.md` → *Commit*) and record the answer in the checklist's *Commit* section.
