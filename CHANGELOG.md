# Changelog

All notable changes to packages in this monorepo are documented here.

---

## 2026-12-27 — sync with the Jokelboard API of 1 December 2026

`@yeetgodpro1324/jokelboard-ts` 2.0.0, `@yeetgodpro1324/jokelboard-js` 2.0.0, `jokelboard` (Python) 3.0.0

### Breaking
- `createList` / `create_list` returns the list, not the whole reply
- JS `createCard` returns the card, not the whole reply (matches TS and Python)
- `getMe()` may return `organisation` instead of `user` (TS type is now the `MeResponse` union)
- `configureOrgBotToken` / `configure_org_bot_token` returns the bot identity, which is what the API sends
- TS `Token.bot` is `{ name, avatarUrl }`; `BoardCard.image.data` is optional

- `createBoardToken`, `createProfileToken` and `createOrgToken` are typed as returning the secret string, which is what the API documents

### Deprecated
- All `*Token` / `*Tokens` methods and `configureOrgBotToken`: the API says key management needs a web session

### Added
- `streamEvents` / `stream_events` and `verifyWebhookSignature` / `verify_webhook_signature`
- `getBoardRevision`; `getBoard` filters (`projection`, `listId`, `lists`, `images`)
- `headers` option and `SANDBOX_BASE_URL`
- Title/filler card fields, comment reactions, list `sort`, endpoint permissions, new error codes
- `createList` custom `id`; Python `create_card` gains `card_id`, `kind`, `due_join`, `due_depart`

### Fixed
- `getMe()` threw for organisation keys (TS/JS)
- Keys that can write but not read a board can now write (without a revision guard)
- `RateLimitError.code` keeps `card_rate_limited`; `503 server_busy` is retried
- Python percent-encodes ids in URLs and can send `name=None` to remove a bot
- Examples: card links are strings, and package names match `package.json`

---

## jokelboard (Python)

### 2.0.0

- Full rewrite to reach feature parity with JS/TS packages
- Added `BoardClient` proxy (`client.board(board_id?)`)
- Added `get_lists()`, `get_card()`, `find_card()`, `find_card_by_title()`, `find_card_by_id()`
- Added `get_custom_field()`, `get_custom_fields()`, `set_custom_field()`, `set_custom_fields()`
- Added `patch_card(board_id, card_id, patch)` — accepts dict or callable `(card, list, board) -> dict`
- Added `with_fresh_revision()` with `_FreshRevisionContext`
- Added `resolve_board_id()` with `default_board_id` fallback
- Added `find_card` as a named export (synchronous helper)
- Added `CardMatch`, `PatchCardFn` types
- `vault_card` and `restore_card` now go through `_with_revision`
- `create_list`, `create_card`, `move_card`, `add_comment` now go through `_with_revision`
- Per-board `threading.Lock` serialises concurrent writes
- Added `JokelboardConfigurationError` distinct from `JokelboardError`
- All errors enriched: `method`, `path`, `retryable`, `to_dict()`
- Token stripped from all error `.raw` via `_redact_token`
- Removed `limit`/`window_ms` from `RateLimitError` to match JS/TS
- URL validation: rejects credentials, query strings, fragments, non-HTTPS (localhost exempted)
- `revision` removed from public method signatures — handled internally

### 1.0.0

- Initial release: basic board, card, vault, token management

---

## @yeetgodpro1324/jokelboard-js

### 1.4.0

- Added `BoardClient` proxy returned by `client.board(boardId?)`
- Added `client.board().getLists()` convenience method
- Added `client.board().cards.get()`, `.findByTitle()`, `.findById()`
- Added namespaced frozen APIs: `client.boards`, `client.lists`, `client.cards`, `client.vault`, `client.plugin`
- Added `getLists()`, `getCard()`, `findCardByTitle()`, `findCardById()` on main client
- Added `getCustomField()`, `getCustomFields()`, `setCustomField()`, `setCustomFields()`
- Added `withFreshRevision()` public API with `boardClient` context
- Added `resolveBoardId()` with `defaultBoardId` fallback
- Added `findCard` as a named export for synchronous board traversal
- `plugin` is now a frozen plain object (was a `PluginClient` instance)
- `vaultCard` and `restoreCard` now go through the write queue and revision loop
- Errors enriched with `method`, `path`, `retryable`, `toJSON()` on all error classes
- Added `JokelboardConfigurationError` distinct from `JokelboardError`
- Token is stripped from all error `.raw` bodies via recursive redaction
- URL validation: rejects credentials, query strings, hashes, non-HTTPS (localhost exempted)
- `patchCard` accepts a function `(card, list, board) => fields`
- Concurrent writes to the same board are serialised via a per-board promise queue

### 1.3.0

- Added `patchCard` with revision-safe write queue
- Added `_withRevision` internal for all board writes
- Added `RateLimitError`, `RevisionConflictError`
- Auto-retry on 429 with `retryOnRateLimit` option

### 1.2.0

- Added vault methods: `vaultCard`, `restoreCard`, `getVault`, `purgeCard`
- Added board token, profile token, org token management methods

### 1.1.0

- Added `addComment`, `moveCard`, `getCardLink`

### 1.0.0

- Initial release: `listBoards`, `getBoard`, `createCard`, `updateCard`

---

## @yeetgodpro1324/jokelboard-ts

### 1.1.0

- Full rewrite to reach feature parity with JS package 1.4.0
- Added `BoardClient` class with all namespaced frozen sub-APIs
- Added `getLists()`, `getCard()`, `findCardByTitle()`, `findCardById()` on `JokelboardClient`
- Added `getCustomField()`, `getCustomFields()`, `setCustomField()`, `setCustomFields()`
- Added `withFreshRevision()`, `resolveBoardId()`, `board()`
- Added `findCard` named export
- `plugin` is now a frozen plain object on the main client
- `vaultCard` and `restoreCard` go through `_withRevision`
- `JokelboardConfigurationError` added
- All error classes: `method`, `path`, `retryable`, `toJSON()`, token redaction
- New types: `CardMatch`, `PatchCardFn`, `WithFreshRevisionContext`, `BoardClientInterface`
- `ClientOptions` extended: `defaultBoardId`, `maxConflictRetries`, `fetchImpl`
- Removed `revision` from `CreateCardOptions`, `AddCommentOptions`, `MoveCardOptions`
- ESM + CJS dual build via tsup

### 1.0.0

- Initial release: typed wrappers for boards, cards, comments, vault, tokens
