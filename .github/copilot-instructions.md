# Copilot Instructions

- Read `ARCHITECTURE.md` first; it is the source of truth for stack, structure, and conventions.
- When rules conflict, `ARCHITECTURE.md` takes precedence.
- Stack: TypeScript (strict), Next.js App Router (React), Tailwind CSS, shadcn/ui.
- All UI text in Traditional Chinese (zh-TW, Taiwan phrasing: 使用者, 專案).
- Keep `components/ui/` generic and free of business logic.
- Keep UI presentational; business logic lives in `lib/`.
- Components must access data through repository interfaces in `lib/data/`; never access Firebase or `localStorage` directly.
- Server-only Firebase code and credentials must never be exposed to client components.
- Use CSS variables from `app/globals.css`; do not hardcode colors or design tokens.
- No new npm packages without approval.
- Before a PR: `npm run lint`, `npm run test:unit`, `npm run test:e2e`.
- Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`).
- Never commit secrets or `.env*`.
