# server/AGENTS.md — Bun API Server

## Module Context

Bun-native HTTP server (`Bun.serve`) that proxies generation requests to Anthropic Claude or Google Gemini. Keeps API keys server-side; never returns them to the client.

## Tech Stack Constraints

- Uses `Bun.serve()` — not Node.js `http`, not Express, not Hono. Do not add web framework dependencies.
- HTTP client: native `fetch` — do not add axios or node-fetch.
- Port: **3002** (hardcoded). Vite proxies `/api/*` to this port.

## API Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/config` | Returns `{ envKeys: { anthropic: bool, google: bool } }` — tells frontend which keys are available |
| POST | `/api/generate` | Accepts `{ prompt, provider, apiKey?, stream? }`, returns `{ code }` JSON (non-streaming) or SSE stream (streaming mode) |

All responses must include `CORS_HEADERS`. OPTIONS preflight must return 200 with `CORS_HEADERS`.

## Key Resolution Order

```
resolveApiKey(provider, clientKey):
  1. clientKey (from request body) — user-provided via UI
  2. ENV_KEYS[provider] — from .env file
  3. null → return 400
```

Never log resolved API keys.

## Code Post-Processing

Generated AI output passes through two functions before the response:
1. `stripCodeFences(text)` — removes markdown code fences the model may add.
2. `ensureRenderCall(code)` — appends `render(<ComponentName />)` if missing.

If adding a new AI provider, apply both post-processing steps to its output.

## Error Handling Patterns

- `429` from upstream API → return 429 with Korean retry message.
- `503` from upstream API → return 503 with Korean retry message.
- Missing API key → return 400 with provider-specific env var name in message.
- All other errors → return 500 with `err.message` (sanitize before shipping if key details could appear).

## Streaming

The `/api/generate` endpoint supports streaming responses via Server-Sent Events (SSE).

**Non-streaming mode** (default): `stream: false` or omitted
- Request: `POST /api/generate` with body `{ prompt, provider, apiKey? }`
- Response: `{ code }` as JSON object
- Behavior: Returns full code after LLM completes

**Streaming mode**: `stream: true`
- Request: `POST /api/generate` with body `{ prompt, provider, apiKey?, stream: true }`
- Response: `text/event-stream` SSE with events:
  - `{"type":"chunk","text":"..."}` — incremental raw text tokens from LLM
  - `{"type":"done","code":"..."}` — final post-processed code (after stripCodeFences + ensureRenderCall)
  - `{"type":"error","message":"..."}` — error event with error description

Frontend must NOT use chunk.text directly with react-live; react-live requires the full code from done event before rendering.

## Local Golden Rules

Do:
- Add `CORS_HEADERS` to every `Response.json()` call, including error responses.
- Keep `SYSTEM_PROMPT` as the single source of truth for generated component rules.

Don't:
- Do not add authentication/session middleware — this is a local dev proxy only.
- Do not change the port without updating `vite.config.ts` proxy configuration.
