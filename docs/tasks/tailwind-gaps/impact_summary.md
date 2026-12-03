# Impact summary — tailwind-gaps

- `app/app.css`: light/dark token pairs, chart tokens, spacing tokens, `dark` variant, `page-container` (widest blast radius).
- `app/root.tsx`: new `loader`, `shouldRevalidate`, `<html>` class, color-scheme meta. New `/theme` public resource route, `theme.server.ts`, `Theme` enums, `useTheme`, `ThemeToggle`, 3 icons.
- Header/Footer/app-layout/AuthLayout: `page-container`, `h-header`, `min-h-dvh`, nav switch `sm`→`md`.
- Card padding and section spacing via tokens across posts, users, analytics, profile, auth, chat.
- Analytics: chart tokens, tooltip/legend styling, `lg` grids, table scroll wrappers.
- Chat windows: dvh-based height. `cn.ts`: spacing theme. Docs: CLAUDE.md, tailwind plan.
- Backend/API: none.
