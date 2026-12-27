# API Reference

Method names follow each language's convention:
- TypeScript/JS: `camelCase`
- Python: `snake_case`

---

## Me

### `getMe()` / `get_me()`
Returns `token` plus, for board and profile keys, `user`. Organisation keys return `organisation` (`{ id, name }`) and **no** `user`; branch on `token.kind`.

---

## Boards

### `listBoards()` / `list_boards()`
Returns all boards reachable by the token.

### `getBoard(boardId, options?)` / `get_board(board_id, *, projection, list_id, lists, images)`
Fetches a single board including its data (lists, cards, presets).

| Option (TS/JS / Python) | Values | Effect |
|--------|------|-------------|
| `projection` / `projection` | `full` (default), `cards` | `cards` drops comments, attachments, cover images, vaulted cards and presets |
| `listId` / `list_id` | string | Return one list |
| `lists` / `lists` | string[] | Return several lists, in board order. Not with `listId` |
| `images` / `images` | `embed`, `refs` | How covers are carried. `board.images` says which you got |

Unless you ask for `embed`, covers totalling over 2 MiB come back as references (`mediaId`, no `data`). Do not pass a filtered board to `replaceBoard`: whatever was filtered out would be deleted.

### `getBoardRevision(boardId)` / `get_board_revision(board_id)`
Cheap change probe. Returns `{ id, revision, updated_at }`.

### `replaceBoard(boardId, data, revision?)` / `replace_board(board_id, data, revision=None)`
Replaces the entire board data object. Optionally pass the current `revision` to guard against concurrent writes. A key that cannot read the board gets back only `{ id, revision }`.

---

## Lists

### `createList(boardId, title, options?)` / `create_list(board_id, title, *, id=None)`
Creates a list at the end of the board and returns it.

| Option | Type | Description |
|--------|------|-------------|
| `id` | string | Custom list ID (optional) |

---

## Cards

### `createCard(boardId, listId, title, options?)` / `create_card(...)`
Creates a card. Returns `{ id, ticket, createdAt, title, categoryId }`. Python keyword names are `snake_case` (`category_id`, `due_join`, `card_id` for `id`).

| Option | Type | Description |
|--------|------|-------------|
| `categoryId` | string | Priority category (e.g. `P1`) |
| `description` | string | Card description (max 8,000 chars) |
| `descriptionMode` | `plain` \| `markdown` \| `fields` | |
| `descriptionSize` | `small` \| `normal` \| `large` | |
| `labels` | Label[] | Up to 50 labels per card |
| `assignees` | string[] | Roblox user IDs |
| `due` | `{ iso: string }` | Due date in ISO 8601 |
| `dateType` | `due` \| `static` \| `employee` | `static` has no overdue styling; `employee` shows join/depart dates |
| `dueJoin` / `dueDepart` | `{ iso: string }` | Employee join and depart dates |
| `id` | string | Custom card ID |
| `kind` | `filler` | Minimal filler card. Title cards cannot be created through the API |
| `checklist` | `{ items: [...] }` | Up to 200 checklist items |
| `attachments` | `{ name, url }[]` | Up to 100 attachments |

### `updateCard(boardId, cardId, fields)` / `update_card(board_id, card_id, fields)`
Partially update a card. Only include fields you want to change. Pass `null` to clear optional fields. This is a raw PATCH — if you pass a `revision`, it's on you to have fetched a current one; on a stale revision the call throws `RevisionConflictError` with no retry. Use `patchCard` instead when you're reading-then-writing a field (like `checklist`) to avoid managing revisions by hand.

**Setting custom field values:**
```ts
await client.updateCard('board-id', 'card-id', {
  fieldValues: { 'owner-team': 'platform', 'discord-id': '1234567890' },
});
```

### `patchCard(boardId, cardId, patchOrFn)` / `patch_card(board_id, card_id, patch_or_fn)`
Revision-safe card update. Accepts either a plain fields object (same shape as `updateCard`) or a function `(card, list, board) => fields` that receives the card's current state and returns the patch to apply. The wrapper fetches the board's current revision, calls your function against it, and retries automatically (up to `maxConflictRetries`, default 1) if another writer wins the race — no manual revision handling needed. Prefer this over `updateCard` for read-modify-write patches, especially on fields like `checklist` where the API requires the whole array on every write.

```ts
await client.patchCard('board-id', 'card-id', card => ({
  checklist: {
    items: card.checklist.items.map(item =>
      item.id === 'item-id' ? { ...item, done: true } : item
    ),
  },
}));
```

### `moveCard(boardId, cardId, toListId, options?)` / `move_card(...)`
Move a card to another list or reorder within the current list.

| Option | Type | Description |
|--------|------|-------------|
| `position` | number | 0 = top, omit = bottom |

### `getCardLink(boardId, cardId)` / `get_card_link(board_id, card_id)`
Returns the shareable web URL for a card, as a string. Vaulted cards have no link.

### `addComment(boardId, cardId, text, options?)` / `add_comment(...)`
Adds a comment. Regular comments cap at 3,000 chars; pass `kind: 'docucomment'` for up to 15,000 chars.

---

## Vault

### `getVault(boardId)` / `get_vault(board_id)`
Lists soft-deleted cards grouped by source list.

### `vaultCard(boardId, cardId)` / `vault_card(...)`
Soft-deletes a card into the vault.

### `restoreCard(boardId, cardId, options?)` / `restore_card(...)`
Restores a vaulted card.

| Option | Type | Description |
|--------|------|-------------|
| `toListId` | string | Destination list (defaults to source list) |
| `position` | number | Position in the list |

### `purgeCard(boardId, cardId, revision?)` / `purge_card(...)`
**Permanently deletes** a vaulted card. This action is irreversible.

---

## Writes, revisions and restricted keys

`createList`, `createCard`, `patchCard`, `moveCard`, `addComment`, `vaultCard` and `restoreCard` fetch the current revision and retry conflicts for you. An organisation key may be allowed to write a board it cannot read (no `boards.read` endpoint permission). These methods then write **without** a revision, so there is no conflict protection, and the function form of `patchCard` throws `api_endpoint_permission_denied`.

Filler and title cards accept only `title` in a patch.

---

## Events

### `streamEvents(options)` / `stream_events(*, on_open=None, reconnect_delay=1.0)`
Tells you when a board the key can read changes, instead of polling. Needs `boards:read` (organisation keys: `boards.read` and `boards.list`). Not available on the Sandbox API.

An event is `{ id, type: 'board.changed', boardId, revision, at }`. It does not say what changed: read the board. Nothing is replayed, so compare revisions after every connect (`onOpen` / `on_open`). Reconnects back off up to 60s; the stream stops if the key is revoked, loses access, or the client sends bad frames.

```ts
const stream = client.streamEvents({
  onOpen: () => catchUp(),
  onEvent: event => console.log(event.boardId, event.revision),
  onError: err => console.error(err.message),
});
// later: stream.close();
```

```python
# pip install 'jokelboard[events]'
for event in client.stream_events(on_open=catch_up):  # blocks; break to stop
    print(event["boardId"], event["revision"])
```

TS/JS use the built-in `WebSocket` of Node 22+. On older Node, pass `webSocketImpl` (the `ws` package). Do not open streams from a web page.

### `verifyWebhookSignature(secret, header, rawBody, toleranceSeconds?)` / `verify_webhook_signature(...)`
Standalone function. Checks `X-Jokelboard-Signature` against the raw request body and rejects timestamps more than 5 minutes off. Async in TS/JS. Pass the bytes as received, not re-serialised JSON.

Webhooks are configured in the Jokelboard web UI (the API notes they are still rolling out).

---

## Tokens

> **These methods are unlikely to work with an API key.** Jokelboard's key-management endpoints authenticate with a logged-in web session (cookie and CSRF token), not a bearer token, and the profile and organisation ones live under `/api/...`, not `/api/v1/...`. Manage keys, bots and endpoint permissions in the web UI. The methods are **deprecated**, kept for backwards compatibility, and may be removed in the next major version. The `create*` methods return the key secret as a string.

### Board tokens
- `listBoardTokens(boardId)` / `list_board_tokens(board_id)`
- `createBoardToken(boardId, name, type)` / `create_board_token(board_id, name, type)` — `type`: `programmatic` | `plugin`
- `deleteBoardToken(boardId, tokenId)` / `delete_board_token(board_id, token_id)`

### Profile tokens
- `listProfileTokens()` / `list_profile_tokens()`
- `createProfileToken(name)` / `create_profile_token(name)`
- `deleteProfileToken(tokenId)` / `delete_profile_token(token_id)`

### Org tokens
- `listOrgTokens(orgId)` / `list_org_tokens(org_id)`
- `createOrgToken(orgId, name)` / `create_org_token(org_id, name)`
- `deleteOrgToken(orgId, tokenId)` / `delete_org_token(org_id, token_id)`
- `configureOrgBotToken(orgId, tokenId, config)` / `configure_org_bot_token(org_id, token_id, *, name, avatar)`

Bot config:
- `name` — display name (max 32 chars), pass `null` / `None` to remove bot identity
- `avatar` — WebP data URL (max 16 KiB), pass `null` / `None` to remove avatar only

Returns the bot identity (`{ name, avatarUrl }` or `null`).

---

## Plugin API (`client.plugin`)

Requires a token with `plugin:checklist` scope. Org-owned tokens are not supported.

### `plugin.getBoard(boardId)` / `plugin.get_board(board_id)`
Returns board/list/card/checklist structure only.

### `plugin.toggleChecklistItem(boardId, cardId, itemId)` / `plugin.toggle_checklist_item(...)`
Toggles a checklist item's done state.

### `plugin.getAccessLevel()` / `plugin.get_access_level()`
Probes the plugin access level for the current token.

---

## Client options

| Option | TypeScript/JS | Python | Default |
|--------|--------------|--------|---------|
| API token | `token` | `token` | required |
| Base URL | `baseUrl` | `base_url` | `https://api.jokelboard.com/api/v1` |
| Timeout | `timeout` (ms) | `timeout` (seconds) | 10s |
| Auto-retry on 429 | `retryOnRateLimit` | `retry_on_rate_limit` | `true` |
| Max retries | `maxRetries` | `max_retries` | `3` |
| Max conflict retries | `maxConflictRetries` | `max_conflict_retries` | `1` |
| Extra headers | `headers` | `headers` | none |

---

## Sandbox

Use a sandbox key (`jkb_sbx_...`) with the exported `SANDBOX_BASE_URL`. No paid plan is needed, nothing is stored, and the board ids are fixed (`sbx-personal`, `sbx-org`). Force outcomes with the `X-Sandbox-Persona` and `X-Sandbox-Scenario` headers.

```ts
const client = new JokelboardClient({
  token: process.env.JKB_SANDBOX_KEY!,
  baseUrl: SANDBOX_BASE_URL,
  headers: { 'X-Sandbox-Persona': 'org' },
});
```
