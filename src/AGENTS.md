# src/AGENTS.md — Frontend

## Module Context

React 19 + TypeScript frontend. Handles user input, AI request orchestration via `useComponentGenerator`, and live rendering of generated component code through react-live.

## Critical Constraint: react-live Code Format

Generated component code passed to `<LiveProvider>` must satisfy all of these:

- **No import statements** — React is injected into scope as a global. Use `React.useState`, `React.useEffect`, etc.
- **No TypeScript syntax** — no type annotations, interfaces, generics, or `as` casts. Plain JavaScript only.
- **Inline styles only** — no CSS class imports or CSS module references.
- **Must end with `render(<ComponentName />)`** — `<LiveProvider noInline>` requires an explicit render call. The server's `ensureRenderCall()` adds this automatically, but manual code must include it.

Violating any of these causes a runtime error in the preview panel.

## Component Patterns

- New UI components go in `src/components/`. One component per file, named with PascalCase matching the filename.
- The `useComponentGenerator` hook in `src/hooks/` owns all API call state (`isLoading`, `error`, `components`). Do not duplicate this state in components.
- `GeneratedComponent` and `Provider` types are the canonical types — import from `src/types/index.ts`, do not redefine locally.

## Local Golden Rules

Do:
- Use `key={component.id}` when mapping `components` array to elements — IDs are stable UUIDs.
- Handle `LiveError` display inside `LivePreview` — errors from react-live are scoped there.

Don't:
- Do not add `import React from 'react'` to generated code passed to react-live. It will break the preview.
- Do not bypass `useComponentGenerator` to call `/api/generate` directly from a component.
- Do not use `useEffect` to trigger generation on mount — generation is user-initiated only.
