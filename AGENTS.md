# AGENTS.md

Instructions for AI coding agents working in this repository.

## What this is

Three hand-written, parallel API clients for [Jokelboard](https://jokelboard.com) — TypeScript, plain JavaScript, and Python — plus shared markdown documentation under `docs/`. There is no code generator and no shared IDL; the three packages are kept in sync by hand. **Any change to one client's behavior must be mirrored in the other two**, or the packages drift and silently disagree with each other and with `docs/api-reference.md`.

## Repository layout

```
packages/typescript/   @jokelboard/typescript — strict TS, builds to ESM+CJS via tsup
packages/js/           @jokelboard/js — plain ESM, no build step, ships src/ directly
packages/python/       jokelboard — Python 3.10+, httpx-based
docs/                  Cross-language docs (not per-package)
docs/examples/         One example file per language, kept in sync with README quick-starts
```

Each package also has its own `README.md` with language-specific install/usage — the root `README.md` and `docs/` are the cross-language source of truth for behavior; package READMEs should not contradict them.

## Build & test

```bash
npm install                                    # installs npm workspaces (typescript, js)
npm run build -w packages/typescript           # tsup build
npm run typecheck -w packages/typescript       # tsc --noEmit
node --test packages/js/test/client.test.js    # JS test suite
pip install packages/python                    # Python package (editable-friendly)
```

There is **no automated Python test suite** — CI only runs an inline smoke-import script (see `.github/workflows/ci.yml`). If you touch `packages/python`, verify manually; don't assume CI will catch a regression there the way it would in TS/JS.

Run the JS test suite and the TS typecheck+build before considering any client change done. CI runs all three jobs (`javascript`, `typescript`, `python`) on every push/PR to `main`.

## Conventions

- **Method names**: `camelCase` in TypeScript/JavaScript, `snake_case` in Python, otherwise identical semantics and identical field names in request/response bodies (server-side field names stay `camelCase` even in Python — e.g. `fieldValues`, not `field_values`).
- **Client options**: `token`, `baseUrl`/`base_url`, `timeout`, `headers`, `retryOnRateLimit`/`retry_on_rate_limit`, `maxRetries`/`max_retries`, `maxConflictRetries`/`max_conflict_retries`. Keep option names and defaults identical across all three packages when adding new ones.
- **Errors**: all three expose the same three classes — `JokelboardError` (base, has `.code`/`.status`/`.raw`), `RateLimitError`, `RevisionConflictError`. New API error codes go in the `ErrorCode` union in `packages/typescript/src/errors.ts` and the `ErrorCode` literal in `packages/python/jokelboard/errors.py` — check both when the API introduces a new error code (see `docs/error-handling.md` for the current list).
- **Revision-safe writes**: prefer wiring new mutating endpoints through the `_withRevision`/`_with_revision` pattern (see `patchCard`/`patch_card`) over a raw fields-only PATCH, unless the endpoint has no revision concept at all.
- **Board-scoped clients**: `client.board(boardId)` returns a `BoardClient` with the same methods minus the leading `boardId` argument. New board-level methods should be exposed on both the top-level client and the board-scoped client — check `packages/typescript/src/client.ts` for how `BoardClient` proxies to the top-level implementation.

## Token types — read before touching auth-related code

Jokelboard has two separate API surfaces (Programmatic `/boards/...` and Plugin `/plugin/boards/...`) and four token kinds (`board` × 2 subtypes, `profile`, `org`). **Org tokens cannot use the Plugin API at all** — this is enforced server-side, not something the wrapper can route around. Full matrix: `docs/token-compatibility.md`. If you're implementing a new endpoint, check which surface it belongs to and don't assume org-token support without checking the live API docs.

## Docs that must stay in sync with code

- `docs/api-reference.md` — every public client method must have an entry here. If you add or rename a method, update this file in the same change.
- `docs/error-handling.md` — the error code table must match `ErrorCode` in `errors.ts`/`errors.py`.
- `docs/token-compatibility.md` — update if a new endpoint has surface/token restrictions.
- `README.md` "API coverage" table — update the relevant row when adding a new feature area.
- `llms.txt` / `llms-full.txt` — regenerate `llms-full.txt` (concatenate `README.md` + everything in `docs/`) whenever docs content changes materially; `llms.txt` only needs updating if you add/remove/rename a doc file.

## What NOT to do

- Don't add a method to one language's client without adding it to the other two in the same change.
- Don't hand-edit `packages/typescript/dist/` — it's a build output.
- Don't invent new error codes client-side; they come from the API. If you're unsure a code is real, check `docs/error-handling.md` first.
- Don't assume the Plugin API is a smaller version of the Programmatic API — they're genuinely separate surfaces with different token restrictions, see the token compatibility doc.
