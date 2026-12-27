# Token Compatibility

Jokelboard exposes two distinct API surfaces, and not every token type can reach both. This page is the single source of truth for what works where — check it before picking a token type for a new integration.

## The two API surfaces

| Surface | Client entry point | Base path |
|---|---|---|
| **Programmatic API** | `client.*` (boards, lists, cards, comments, move, vault, tokens) | `/boards/...`, `/organisations/...` |
| **Plugin API** | `client.plugin.*` | `/plugin/boards/...` |

They are not interchangeable. The Plugin API is a narrower, checklist-focused surface intended for interactive plugin/bot integrations tied to a specific human or board; the Programmatic API is the general-purpose REST surface for board and card management.

## Compatibility matrix

| Token kind | Programmatic API | Plugin API (`client.plugin.*`) |
|---|:---:|:---:|
| `board` (type `programmatic`) | ✅ | ❌ |
| `board` (type `plugin`) | ❌ | ✅ |
| `profile` | ✅ | ✅ |
| `org` | ✅ | ❌ **Not supported** |

**The one rule to remember: org tokens cannot use the Plugin API.** Calling `client.plugin.get()`, `client.plugin.toggleChecklistItem()`, or `client.plugin.getAccessLevel()` with an org token fails with a `JokelboardError` whose `code` is `plugin_not_supported_for_org_tokens` (HTTP 403). This is enforced server-side — the wrapper cannot work around it, and no amount of retrying will help.

```ts
try {
  await client.plugin.toggleChecklistItem(boardId, cardId, itemId);
} catch (err) {
  if (err instanceof JokelboardError && err.code === 'plugin_not_supported_for_org_tokens') {
    // Fall back to the Programmatic API instead — see "Migrating" below.
  }
  throw err;
}
```

Board tokens are also surface-restricted, but by their own `type` at creation time (`programmatic` or `plugin`) rather than by kind — see [`createBoardToken`](./api-reference.md#board-tokens).

## Other surfaces

| Surface | Who can use it |
|---|---|
| Events (`streamEvents`) | `boards:read` keys; org keys also need `boards.read` and `boards.list` |
| Sandbox API | Only sandbox keys (`jkb_sbx_...`); real keys are refused |
| Key management (`*Token*` methods) | A logged-in web session, not API keys |

Org keys can be limited to specific endpoints (`token.endpointPermissions` from `getMe()`). See [restricted keys](./api-reference.md#writes-revisions-and-restricted-keys).

## Migrating a Plugin API call to the Programmatic API

If you're building against an org token and need checklist read/write access, use the Programmatic API instead of `client.plugin`:

| Plugin API | Programmatic API equivalent |
|---|---|
| `client.plugin.get()` | `client.getBoard(boardId)` — full board including every card's `checklist` field |
| `client.plugin.toggleChecklistItem(boardId, cardId, itemId)` | `client.patchCard(boardId, cardId, patchFn)` — see below |

The Programmatic checklist patch requires the **entire** `items` array on every write (no single-item toggle endpoint). Use `patchCard`'s function form (see [Cards](./api-reference.md#cards) in the API reference) — it fetches the card fresh, hands it to your callback, and auto-retries on a revision conflict, so you don't have to manage `revision` yourself:

**TypeScript / JavaScript**
```ts
await client.patchCard(boardId, cardId, card => ({
  checklist: {
    items: card.checklist.items.map(item =>
      item.id === itemId ? { ...item, done: !item.done } : item
    ),
  },
}));
```

**Python**
```python
def toggle(card, board_list, board):
    return {
        "checklist": {
            "items": [
                {**i, "done": not i["done"]} if i["id"] == item_id else i
                for i in card["checklist"]["items"]
            ]
        }
    }

client.patch_card(board_id, card_id, toggle)
```

## Choosing a token kind

| If you need... | Use |
|---|---|
| A single-board integration limited to one board's data | `board` token, `type: 'programmatic'` |
| A single-board checklist plugin (toggle items only) | `board` token, `type: 'plugin'` |
| Access to everything you personally own, including the Plugin API | `profile` token |
| Access to every board in an organisation, for a service/bot account | `org` token — but see the Plugin API restriction above |

Always pick the narrowest token kind that does the job — see [Authentication → Security](./authentication.md#security).
