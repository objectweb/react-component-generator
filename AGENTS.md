# AGENTS.md

## Operational Commands

Package manager: **bun only** — never use npm, yarn, or pnpm.

```
bun install                  # install dependencies
bun run dev                  # start API server + Vite frontend concurrently
bun run server               # start API server only (port 3002, hot-reload)
bun build                    # TypeScript compile + Vite production build
bun lint                     # run ESLint
bun preview                  # preview production build locally
```

Frontend dev server: http://localhost:5173
API server: http://localhost:3002

## Golden Rules

**Immutable constraints:**

- Never hardcode API keys in source files. Keys live in `.env` (ANTHROPIC_API_KEY, GOOGLE_API_KEY) or are passed from the client UI at runtime.
- The backend is an API proxy — it must never expose raw API keys to the frontend response.
- All AI-generated component code must remain plain JavaScript (no TypeScript syntax). The react-live runtime does not support TypeScript.

**Do's:**
- Keep `.env.example` up to date when adding new environment variables.
- Use the `Provider` union type (`'anthropic' | 'google'`) from `src/types/index.ts` for any provider-related logic.
- CORS headers (`CORS_HEADERS` object in `server/index.ts`) must be attached to every server response.

**Don'ts:**
- Do not add CSS file imports to generated component code — inline styles only.
- Do not install additional frontend state management libraries; the hook pattern in `useComponentGenerator` is sufficient.
- Do not expose `/api/generate` errors verbatim that may leak internal API key details.

## Project Context

React Component Generator: accepts a natural-language prompt, calls Claude or Gemini to generate a self-contained React component, and renders it live in the browser using react-live.

Tech stack: React 19, TypeScript, Vite, Bun, react-live, ESLint, concurrently.

## Standards

- TypeScript strict mode is enabled (`tsconfig.app.json`). All source files must be fully typed.
- Git commits: use Conventional Commits format (`feat:`, `fix:`, `refactor:`, etc.).
- ESLint config is in `eslint.config.js`. Run `bun lint` before committing.
- Maintenance: if a rule in this file conflicts with the actual code behavior, update this file and note the discrepancy in the commit message.

## Context Map

- **[Frontend — React components, hooks, types](./src/AGENTS.md)** — Modifying UI, live preview behavior, or component generation state.
- **[Backend — Bun API server, provider integrations](./server/AGENTS.md)** — Modifying API routes, AI provider calls, or server-side key handling.
