# Tailwind gaps: dark mode, responsive depth, spacing tokens, @utility

- Date: 2026-12-03
- Source: prompt (gap analysis of commit `36d84a8` against the "Utility-first CSS (Tailwind CSS)" Junior JS Frontend topic list)

## 1. Feature description

### 1.1. Why?

The Tailwind refactor (`36d84a8`) covers most of the "Utility-first CSS" topic list, but four points are missing or partial:

| Topic point | Current state |
|---|---|
| State variants: dark mode | No `dark:` variant and no dark theme (0 uses). Tokens were prepared for it but never overridden. |
| Responsive design, mobile-first | `sm:` is used 36 times, `lg:` 7, `md:` 2, `xl:` 0. Few real breakpoint tiers. |
| Configuration: custom spacing | `@theme` customizes colors, fonts and the type scale only. No spacing tokens. |
| Extracting reusable patterns: `@utility` | Only the `cv-auto` / `cv-auto-sm` utilities exist, and they are performance helpers, not layout patterns. The shell classes `mx-auto max-w-5xl px-4 sm:px-6 lg:px-8` are copy-pasted. |

### 1.2. Goal

After this ships:

- A visitor (anonymous or logged in) can choose Light / Dark / System. The choice persists across visits and the first paint is already correct, with no flash.
- Every page, including the Recharts analytics dashboard, is readable and consistent in both themes.
- The layouts adapt through deliberate `sm` / `md` / `lg` / `xl` tiers: no horizontal overflow at 320 px, and the wider screens use their space.
- Page gutters and card padding come from named spacing tokens, and the repeated page-shell pattern is one `@utility`.

### 1.3. Challenges / Risks

- **SSR flash of wrong theme.** Needs the server to know the theme (cookie, D1) and a CSS-only strategy for "System".
- **`light-dark()` browser support.** The token approach (D6) needs Safari ≥ 17.5, Chrome ≥ 123 and Firefox ≥ 120. On older engines the tokens would resolve to nothing. This needs an early spike and, if the support floor is unacceptable, the fallback in D6.
- **Revalidation cost.** A fetcher action revalidates every loader on the page by default. The toggle must not re-run the posts / analytics queries (D5).
- **Recharts colors** are hard-coded hex strings, so they ignore CSS variables today (D3).
- **Dark palette contrast.** A mechanical slate inversion often fails WCAG AA for the faint / disabled text tokens, and the `dataviz` palette is validated for the current light surfaces only.
- **`tailwind-merge`.** Any new `--text-*` token must be registered in `app/lib/cn.ts`. This DFA adds none, so no change is needed there.
- **Chat height.** `ChatWindow` uses `h-full`, but no ancestor was found that gives it a height. To verify during implementation (see §7).

## 2. Non-functional requirements

- **Performance:**
  - The root loader reads only a cookie (no backend call, no new waterfall).
  - Toggling the theme revalidates only the root loader (D5).
  - Dark mode adds no JS bundle and no blocking inline script. Tokens are CSS only.
  - Charts stay code-split in the analytics route.
- **Security:** the theme cookie holds a non-sensitive enum. The action validates it against an allow-list and ignores anything else. No secrets in the loader payload.
- **Accessibility:**
  - Text tokens meet WCAG AA (4.5:1 normal text, 3:1 large text and UI) in both themes, measured and recorded.
  - The toggle is a labelled control with the current state exposed (`aria-pressed` per option or `role="radiogroup"`), keyboard operable, with the standard focus ring.
  - Respect `prefers-reduced-motion` for any theme transition (no transition is planned).
- **Resilience:** if the cookie is missing or malformed, the app falls back to System. If JS is off, System mode and an existing cookie still work. Only changing the theme needs JS (the toggle is a `<form>`, see §7).
- **SEO / sharing:** no change to `meta`. Add `<meta name="color-scheme" content="light dark">`.
- **Compatibility:** the minimum browser floor is raised by `light-dark()` (see §1.3). Record the floor in `CLAUDE.md`.

## 3. Sequence diagram

```mermaid
sequenceDiagram
    actor U as User
    participant B as Browser
    participant S as RR server
    U->>B: open any page
    B->>S: GET /posts (Cookie: theme=dark)
    S->>S: root loader reads theme cookie
    S-->>B: HTML <html class="dark"> + CSS (no flash, no inline script)
    U->>B: click "Light" in header toggle
    B->>B: root Layout reads pending fetcher, applies class "light" now (optimistic)
    B->>S: POST /theme (fetcher, defaultShouldRevalidate=false)
    S->>S: validate value, serialize cookie
    S-->>B: 200 + Set-Cookie: theme=light
    B->>S: revalidate ONLY root loader (root shouldRevalidate)
    S-->>B: { theme: "light" }
    Note over B: class stays "light"; page loaders are not re-run
```

System mode: the server emits no class at all and the CSS decides through `prefers-color-scheme` (see §8). No JS is involved on first paint.

## 4. Routes & data flow

| URL | Route module | Kind | Auth level | Exports | Notes |
|---|---|---|---|---|---|
| (root) | `app/root.tsx` | root layout | public | **new** `loader`, **new** `shouldRevalidate`, changed `Layout` | Reads the theme cookie, applies `class` on `<html>` |
| `/theme` | `app/routes/theme/theme.tsx` (new) | resource route (fetcher target, no default export) | public (see override in §10) | `action` | Validates and sets the `theme` cookie |

Register `theme` in `app/routes.ts` outside `layout("routes/app-layout.tsx")` (like `logout`) and add `paths.theme()` to `app/lib/paths.ts`.

**Root loader:**

- Reads: the `Cookie` header only, through a `createCookie("theme")` helper in a new `app/lib/theme.server.ts`.
- Returns `{ theme: "light" | "dark" | "system" }`. Missing or invalid cookie → `"system"`. Nothing else.
- No parallelism concerns (a single synchronous parse).

**Root `shouldRevalidate`:**

- Returns `true` when `formAction` is `paths.theme()`; otherwise returns `defaultShouldRevalidate`.
- The toggle submits with `defaultShouldRevalidate: false`, so all other routes skip revalidation. Same precedent as the post view-count route. **Verify the option and the root override against the installed v8 docs before coding.**

**Theme action:**

- Reads the form field `theme` (new enum `ThemeFormField` in `app/enums/`, per the house rule on form-field names).
- Validates against the `Theme` allow-list. Invalid value → `data({ error }, { status: 400 })` via the project's standard shape.
- Success → `data({ theme }, { headers: { "Set-Cookie": ... } })`. No redirect (a redirect would navigate the user away).
- Cookie: `path=/`, `sameSite=lax`, `maxAge` 1 year, `secure` in production, `httpOnly` true (the client never reads it).

**Root `Layout`:**

- Computes the effective class from the loader data, overridden by a pending theme fetcher (`useFetchers()`) for an instant switch.
- The root loader data can be missing when the root loader itself failed, so the Layout must fall back to `"system"`.

## 5. API operations consumed

n/a — no GraphQL operation is added, changed or removed. No codegen is needed. Route types must be regenerated (`npm run typecheck`) after adding the route and the root loader.

## 6. Backend requirements

none — the preference lives only in a browser cookie, not in the user profile. Cross-device sync and surviving cleared cookies are explicitly out of scope (D8).

## 7. UI states & components

### Dark mode

- **New `ThemeToggle`** (presentational + its own `useFetcher`, same pattern as other fetcher-owning components):
  - A segmented control with three options (Light / Dark / System), each a `<button type="submit" name="theme" value="…">` inside a `<fetcher.Form method="post" action={paths.theme()}>`. This works without JS where the form posts normally and falls back to a full-page response.
  - Shows the current option as selected (`aria-pressed`), derived from the pending fetcher first and loader data second.
  - Placed in `Header` (right cluster, visible at all widths). `AuthLayout` pages follow the theme but get no toggle (D7).
  - Variants via `cva`, built on the existing `Button` styles where possible. New icons (`Sun`, `Moon`, `Monitor`) go in `Icons.tsx`.
- **Tokens.** Every semantic token in `app/app.css` gets a dark value (D6). Indicative mapping (final values are decided and contrast-checked during implementation):

| Token group | Light (today) | Dark (proposed) |
|---|---|---|
| `background`, `surface-subtle` | slate-50 | slate-950 |
| `surface` | white | slate-900 |
| `surface-muted` | slate-100 | slate-800 |
| `overlay` | slate-900 | black (so `bg-overlay/40` still dims) |
| `foreground*` (strong → faint) | slate-900 → 400 | slate-50 → 500, checked against AA per step |
| `border*` | slate-200 / 100 / 300 | slate-800 / 900 / 700 |
| `brand`, `brand-strong` | blue-600 / 700 | blue-500 / 400 (AA on `surface`) |
| `brand-subtle/muted/accent` | blue-50 / 100 / 200 | blue-950 / 900 / 800 |
| `danger*`, `success*`, `warning*`, `announcement*` | 600–700 text, 50–100 fills | 400 text, 950–900 fills |
| `focus-ring`, `rating`, third-party brand colors | unchanged | unchanged (check contrast of focus ring on dark surface) |

- **`dark:` variant.** A custom variant is declared so `dark:` utilities respond to both the class (`.dark`) and System mode (media query, unless `.light` is present). Tokens carry nearly all of the dark styling, and `dark:` is reserved for the few non-token cases (e.g. image dimming, shadows) so the topic is demonstrated without scattering raw overrides. The exact `@custom-variant` form must be verified in the spike against Tailwind 4.2.
- **Charts.** Analytics hex constants (`SEQUENTIAL_BLUE`, `DIVERGING_*`, `STATUS_GOOD`, `MUTED`, `GRID_COLOR`, `AXIS_COLOR`, `RATING_RAMP`) become `--color-chart-*` tokens with light and dark values. The Recharts props receive `var(--color-chart-*)`, and the Tooltip / Legend content styles use surface and border tokens. Dark values are validated with the `dataviz` skill's palette and validator, and the "validated palette" comment is updated.
- **States:** the toggle has idle, pending (optimistic selection) and error (invalid value → inline `ErrorMessage`, selection reverts to the loader value). No loading skeleton is needed.

### Responsive depth

Mobile-first: the unprefixed class is the phone layout, then `sm` (640) → `md` (768) → `lg` (1024) → `xl` (1280). Findings from the code audit and the planned change (all to be confirmed visually at 320 / 375 / 768 / 1024 / 1280 / 1536 px):

| Area | Finding | Change |
|---|---|---|
| Header, mobile nav | A second row of up to 6 links in `flex gap-1`, which overflows at 320–375 px for an admin | Make the row horizontally scrollable (`overflow-x-auto`, `shrink-0 whitespace-nowrap`) with the same gutter |
| Header, desktop nav | Desktop nav appears at `sm` (640 px) with up to 6 labelled links plus avatar and toggle, too tight | Move the desktop / mobile switch from `sm` to `md`, and hide the profile name and nav icons at the tight range (see Open question 1) |
| App shell | `max-w-5xl` at every width, nothing for large screens | Keep `max-w-5xl` through `lg`, add an `xl` tier only if the lists benefit (decide in the visual pass) |
| Users list, chat room list | `sm:grid-cols-2` only | Add `lg:grid-cols-3` |
| Analytics | Two-column chart / table grids start at `sm` (about 300 px per column); five `<table>`s without an overflow wrapper | Start the two-column grids at `lg`; wrap each table in `overflow-x-auto` |
| Posts filter | `sm:grid-cols-3` for date / date / reading time | `sm:grid-cols-2 lg:grid-cols-3` if the visual pass shows cramped fields |
| Chat window | `h-full` with no height-giving ancestor; page shells use `min-h-screen` (`100vh`, wrong under mobile browser bars) | Give the chat page an explicit height from the header token (`h-[calc(100dvh-…)]` using `--spacing-header`), and use `min-h-dvh` for the shells (`app-layout` ×2, `AuthLayout`) |
| Modal | Already a bottom sheet on mobile and centered from `sm` | No change |
| Chat master-detail at `md+` | Room list and room are separate routes | Out of scope (new feature, not a styling gap) |

### Spacing tokens

`@theme` extends the default scale (no `--spacing-*: initial`), so every existing `p-4`, `gap-3` etc. keeps working. New semantic tokens:

| Token | Value | Replaces |
|---|---|---|
| `--spacing-gutter` | 1rem, 1.5rem at `sm`, 2rem at `lg` (overridden under `@media` on `:root`) | `px-4 sm:px-6 lg:px-8` in Header, `app-layout` ×2, Footer |
| `--spacing-card` | 1.25rem, 1.5rem at `sm` | `p-5 sm:p-6` on `Card` usages (posts, users, analytics, …) |
| `--spacing-card-lg` | 1.5rem, 2rem at `sm` | `p-6 sm:p-8` (post card, forms) |
| `--spacing-section` | 1.5rem | `space-y-6` / `gap-6` between page sections |
| `--spacing-header` | 4rem | `h-16` header height, and the chat height calculation |

Because utilities compile to `var(--spacing-…)`, one token override removes the need for a breakpoint-prefixed triplet at every call site. Verify the `@media` override approach against Tailwind 4.2 in the spike.

### `@utility` extraction

- **`page-container`** (plain CSS in `app.css`): `margin-inline: auto; width: 100%; max-width: var(--container-5xl); padding-inline: var(--spacing-gutter)`. Replaces the four copies of the shell classes (Header inner, both `<main>`s in `app-layout`, Footer).
- **Decision recorded (D4):** this is the one extraction. No `@apply` is used. The `outline-hidden focus-visible:ring-2 focus-visible:ring-focus-ring` focus pattern (4 call sites) was considered and kept inline, because a faithful `@utility` would need `@apply` and CLAUDE.md prefers inline utilities for small patterns.
- **Rule of thumb to document** (CLAUDE.md): extract to a component when markup and behaviour repeat, to `@utility` when only a CSS declaration bundle repeats, and keep inline when it appears fewer than about 3 times.

### Accessibility & copy

- Focus: the toggle keeps the existing ring. After a toggle press the focus stays on the pressed button (the fetcher does not navigate).
- Copy: "Theme", "Light", "Dark", "System". The project is not localized.

## 8. SSR, SEO, hydration & bundle

- **SSR:** the theme class is rendered on the server from the cookie. In System mode no class is rendered and the `color-scheme: light dark` + `light-dark()` tokens follow the OS.
- **Hydration:** the class is a pure function of loader data, which is identical on server and client. No `localStorage`, no inline script, no `suppressHydrationWarning`. The optimistic override only exists on the client after an interaction.
- **Why not the Vercel `rendering-hydration-no-flicker` inline script:** it exists for client-only storage. A cookie gives the server the answer, so the stricter approach (no script) wins, and the rule is recorded as overridden in §10.
- **SEO / sharing:** no change.
- **Bundle:** no new dependency. CSS grows by one set of dark values per token (a few hundred bytes gzipped). No change to JS chunks.
- **Caching:** all pages are per-user and not cached. Add `Vary: Cookie` only if a public page ever gets `Cache-Control` (none today).

## 9. Actions

1. **Spike (first, small):** in a scratch branch, confirm in Tailwind 4.2 that (a) `light-dark()` values inside `@theme` colors work with opacity modifiers such as `bg-surface/95`, (b) the `@custom-variant dark` form matches both `.dark` and the System media query, (c) the `:root` media-query override of `--spacing-gutter` is picked up by `px-gutter`. If (a) fails, switch to the fallback in D6 before continuing.
2. **Tokens (`app/app.css`):**
   - Add `color-scheme: light dark` on `:root` (with `.light` / `.dark` forcing a single scheme).
   - Convert each `--color-*` token to a light/dark pair (D6) and add the `--color-chart-*` tokens.
   - Add the spacing tokens and their responsive overrides.
   - Add `@custom-variant dark` and `@utility page-container`.
   - Update the explanatory comments (the "future dark theme" note is now real).
3. **Theme plumbing:**
   - `app/enums/` add `Theme` (`Light`, `Dark`, `System`) and `ThemeFormField`.
   - `app/lib/theme.server.ts`: cookie definition, `getTheme(request)`, `serializeTheme(value)`.
   - `app/routes/theme/theme.tsx`: `action` only.
   - `app/routes.ts` + `app/lib/paths.ts`: register `/theme`, add `paths.theme()`.
   - `app/root.tsx`: add `loader`, `shouldRevalidate`, `<meta name="color-scheme">`, class on `<html>` with the optimistic pending-fetcher override, and a fallback for missing loader data in the error path.
4. **UI:**
   - `Icons.tsx`: `Sun`, `Moon`, `Monitor`.
   - `ThemeToggle.tsx` (`cva` variants, `cn()`), mounted in `Header`.
   - Audit and fix remaining dark problems: `Modal` overlay, `Badge` tones, `ChatMessageBubble`, `ShareModal` brand buttons, image placeholders, `Card` shadows (9 `shadow-*` uses).
5. **Charts (`analytics.tsx`):** replace the hex constants with `var(--color-chart-*)`, style the Tooltip / Legend with tokens, and validate the dark values with the `dataviz` validator.
6. **Responsive pass (table in §7):** Header nav switch and scrollable mobile row, users and chat-room grids, analytics grids and table wrappers, posts filter grid, `min-h-dvh` on shells, and the chat window height chain.
7. **Spacing and `@utility` migration:** replace the repeated triplets with `px-gutter` / `page-container`, card padding with `p-card` / `p-card-lg`, and `h-16` with `h-header`. `npm run format` sorts the classes (no hand-ordering).
8. **Docs:** update `CLAUDE.md` (Styling section: theming, spacing tokens, `page-container`, browser floor, the extract-vs-inline rule), and add `dark:` / gutter checks to the Phase 6 grep checklist in `.local/pdp/tailwind/tailwind-refactoring-plan.md`.
9. **Checks:** `npm run format`, `npm run typecheck`, `npm run build`, then the manual scenarios in §12. There is no test suite; new tests only if you ask.

## 10. Best practices applied / overridden

| Rule (source) | How it shapes this design |
|---|---|
| Route data comes from `loader`, not `useEffect` + `fetch` (RR checklist) | Theme is read by the root loader. No effect-based reading of storage. |
| Render is deterministic between server and client (RR checklist, `rendering-hydration-no-flicker`) | Class is derived from loader data; System mode is pure CSS. |
| Return only what the UI renders (`server-serialization`) | Loader returns one string. |
| Mutations are actions, never loaders (RR checklist) | Theme change is a POST action, not a GET link. |
| `useFetcher` for non-navigating mutations (RR `form-vs-fetcher`) | Toggle uses a fetcher form with optimistic state from `useFetchers()`. |
| Don't make loaders revalidate needlessly (RR `defaultShouldRevalidate`) | Submit with `defaultShouldRevalidate: false`, root re-enables for itself. |
| Don't import heavy route-specific deps from shared modules (RR code-splitting) | Charts stay in the analytics route; only tokens are shared. |
| Semantic tokens only, `cn()`/`cva`, no raw palette (CLAUDE.md) | All dark styling flows through tokens; `ThemeToggle` uses `cva`. |
| Routes grouped by feature, `paths.*` for URLs, enums for form fields (CLAUDE.md) | `routes/theme/`, `paths.theme()`, `ThemeFormField`. |

**Overrides:**

- *Vercel `rendering-hydration-no-flicker` (inline script before hydration)* → a server-read cookie plus CSS-only System mode. The server can know the value, so no blocking script is needed.
- *"Every action is protected by its own check or middleware" (RR checklist)* → the `/theme` action is deliberately public. It changes only a non-sensitive display cookie, and it must work for anonymous visitors and on the login page.
- *CLAUDE.md "utility classes only, no `@apply`" (implicit)* → unchanged. One plain-CSS `@utility` is added.

## 11. C4 diagrams

n/a — no architectural change. No new external system, backend dependency or rendering strategy.

## 12. Verification scenarios

| # | Scenario | Route / steps | Expected |
|---|---|---|---|
| V1 | Default / System | Clear cookies, OS light, then OS dark, hard reload `/posts` | Matches OS each time, no flash, no hydration warnings |
| V2 | Choose Dark, reload | Toggle Dark, hard reload | `<html class="dark">` in the server HTML (view source), correct first paint |
| V3 | Choose Light while OS is dark | Toggle Light | Stays light, including after reload |
| V4 | Back to System | Toggle System | Follows OS live (change OS theme without reload) |
| V5 | No page re-fetch on toggle | Network tab on `/posts` and `/analytics` | Only `POST /theme` and one root `.data` request, no posts / analytics queries |
| V6 | Anonymous + auth pages | Toggle on `/login` (or set the cookie) | Works without a session; login / register render in the chosen theme |
| V7 | Invalid input | POST `/theme` with `theme=foo` | 400, cookie unchanged, UI reverts to the loader value |
| V8 | No JS | Disable JS, press a toggle option | Cookie set, page reloads in the new theme |
| V9 | Dark visual sweep | All routes: posts, post detail, my posts, forms, profile, users, chat, chat V2, analytics, payments success/cancel, Share modal, Confirm dialog | No white islands, no invisible text or borders |
| V10 | Contrast | Check every text token and the focus ring against `surface` and `background` in both themes | AA met (4.5:1 text, 3:1 UI) |
| V11 | Charts | `/analytics` as admin in both themes | Lines, bars, grid, axes, tooltip and legend readable; palette passes the `dataviz` validator |
| V12 | Responsive sweep | 320 / 375 / 768 / 1024 / 1280 / 1536 px on posts, users, profile, chat, analytics, Header (user and admin) | No horizontal page scroll; nav usable; tables scroll inside their wrapper; grids change at the planned tiers |
| V13 | Mobile viewport units | iOS/Android emulation with the URL bar collapsing | Shells and chat height don't jump or clip (`dvh`) |
| V14 | Tokens in effect | Grep: no remaining `px-4 sm:px-6 lg:px-8`, `p-5 sm:p-6`, `h-16` (header), raw hex in `analytics.tsx` | None found |
| V15 | Build and types | `npm run format && npm run typecheck && npm run build` | All pass |

## 13. Impact summary

| Module | Change | Notes |
| --- | --- | --- |
| `app/app.css` | Dark values for all color tokens, `--color-chart-*`, spacing tokens, `@custom-variant dark`, `@utility page-container`, `color-scheme` | Highest-impact file: every component consumes these tokens |
| `app/root.tsx` | New `loader`, `shouldRevalidate`, class on `<html>`, color-scheme meta | Runs on every request (cookie read only) |
| `app/routes.ts`, `app/lib/paths.ts` | New `/theme` route and `paths.theme()` | Contract: new URL |
| `app/routes/theme/theme.tsx` | New resource route (action) | Public by design |
| `app/lib/theme.server.ts` | New cookie helper | Server-only |
| `app/enums/` | `Theme`, `ThemeFormField` | Follows the enum house rule |
| `app/components/ThemeToggle.tsx`, `Icons.tsx` | New component, three new icons | |
| `app/components/Header.tsx` | Mounts the toggle, nav breakpoint `sm` → `md`, scrollable mobile row, `page-container`, `h-header` | Touched, shared by every page |
| `app/components/Footer.tsx`, `app/routes/app-layout.tsx` | `page-container`, `min-h-dvh` | Touched, shared by every page |
| `app/components/AuthLayout.tsx` | `min-h-dvh`, theme-aware | |
| `app/components/Card.tsx` and its call sites (posts, users, analytics, profile, PostCard, forms) | Padding via `p-card` / `p-card-lg` | Touched, widest blast radius after the tokens |
| `app/components/Modal.tsx`, `ConfirmDialog.tsx`, `ShareModal.tsx`, `Badge.tsx`, `ChatMessageBubble.tsx` | Dark audit (overlay, tones, brand buttons) | Only fixed if the audit finds problems |
| `app/routes/users/users.tsx`, `app/components/ChatRoomList.tsx` | `lg:grid-cols-3` | |
| `app/routes/analytics/analytics.tsx` | Chart tokens, `lg` grids, table wrappers | |
| `app/routes/posts/posts.tsx` | Filter grid tiers | |
| `app/components/ChatWindow.tsx`, `ChatWindowV2.tsx`, chat routes | Height chain with `dvh` and `--spacing-header` | To verify what gives the height today |
| `app/lib/cn.ts` | No change | No new `--text-*` token |
| `CLAUDE.md`, `.local/pdp/tailwind/tailwind-refactoring-plan.md` | Docs: theming, tokens, `page-container`, browser floor, grep checklist | |
| Backend | none | §6 |

## 14. Decision log

| # | Decision | Options | Decided by |
|---|---|---|---|
| D1 | Theme source of truth | **a. `theme` cookie read in the root loader** · b. localStorage + inline script · c. OS preference only | User |
| D2 | Theme modes | **a. Light / Dark / System** · b. Light / Dark only | User |
| D3 | Charts in dark mode | **a. Move chart colors to `--color-chart-*` tokens** · b. Keep hex, restyle containers only · c. Descope charts | User |
| D4 | Spacing tokens and extraction | **a. Semantic spacing tokens + one `@utility`, no `@apply`** · b. Tokens + `@apply` demo · c. Tokens only | User |
| D5 | Avoid revalidating page loaders on toggle | **`defaultShouldRevalidate: false` on submit + root `shouldRevalidate`** · accept full revalidation | User (accepted proposal) |
| D6 | How dark values are expressed in tokens | **`light-dark()` pairs + `color-scheme`** · `.dark` and `@media (prefers-color-scheme)` override blocks (duplicated, widest support) | User (accepted proposal) |
| D7 | Where the toggle lives | **Header only** · Header + `AuthLayout` | User (accepted proposal) |
| D8 | Persistence scope | **Cookie only: no account sync, no cross-device consistency, lost when cookies are cleared** · sync to a `User.theme` field | User |

## Open questions

1. **Header at tablet width.** With 6 links, `md` (768 px) may still be tight. a. Switch to desktop nav at `md` and hide icons / profile name below `lg` (recommended). b. Switch at `lg` and use the scrollable mobile row for tablets. Decide after measuring at implementation time.
