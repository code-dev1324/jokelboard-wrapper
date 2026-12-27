# Error Handling

All three packages expose the same three error classes.

## Error classes

### `JokelboardError`
Base class for all API errors. Always has:
- `code` — machine-readable error code from the API (e.g. `card_not_found`)
- `status` — HTTP status code
- `message` — human-readable message
- `raw` — raw response body

### `RateLimitError` extends `JokelboardError`
Thrown when the API returns `429`. Only thrown after all retries are exhausted (retry is on by default). `code` is the API's code, such as `rate_limited` or `card_rate_limited`.

Additional properties:
- `retryAfter` / `retry_after` — seconds to wait before retrying
- Extra details such as `limit` and `windowMs` are on `raw`

### `RevisionConflictError` extends `JokelboardError`
Thrown on `409 revision_conflict` — the board was updated after the revision you supplied.

Additional properties:
- `currentRevision` — the board's current revision timestamp; use this to retry

## TypeScript / JavaScript

```ts
import {
  JokelboardClient,
  JokelboardError,
  RateLimitError,
  RevisionConflictError,
} from '@jokelboard/typescript';

const client = new JokelboardClient({ token: 'jkb_...' });

try {
  await client.createCard('board-id', 'list-id', 'My card');
} catch (err) {
  if (err instanceof RateLimitError) {
    console.error(`Rate limited — retry in ${err.retryAfter}s`);
  } else if (err instanceof RevisionConflictError) {
    // Re-fetch the board to get the latest revision, then retry
    console.error(`Conflict — current revision: ${err.currentRevision}`);
  } else if (err instanceof JokelboardError) {
    console.error(`${err.code} (${err.status}): ${err.message}`);
  }
}
```

## Python

```python
from jokelboard import JokelboardClient, JokelboardError, RateLimitError, RevisionConflictError

client = JokelboardClient(token="jkb_...")

try:
    client.create_card("board-id", "list-id", "My card")
except RateLimitError as e:
    print(f"Rate limited — retry in {e.retry_after}s")
except RevisionConflictError as e:
    # Re-fetch the board to get the latest revision, then retry
    print(f"Conflict — current revision: {e.current_revision}")
except JokelboardError as e:
    print(f"{e.code} ({e.status}): {e}")
```

## Automatic retry

By default, `RateLimitError` is never raised unless you've exceeded `maxRetries` (default: 3) — the client waits the `retryAfter` delay and retries automatically.

`503 server_busy` is retried the same way, and surfaces as a `JokelboardError` if retries run out.

To disable this:

```ts
// TypeScript / JavaScript
const client = new JokelboardClient({ token: 'jkb_...', retryOnRateLimit: false });
```

```python
# Python
client = JokelboardClient(token="jkb_...", retry_on_rate_limit=False)
```

## Error codes

| Code | Status | Meaning |
|------|--------|---------|
| `api_token_required` | 401 | No bearer token provided |
| `invalid_api_token` | 401 | Token is bad, unknown, or revoked |
| `api_scope_required` | 403 | Token missing required scope |
| `insufficient_scope` | 403 | Plugin route needs `plugin:checklist` or `boards:write` |
| `api_access_blocked` | 403 | Plan does not include Programmatic API access |
| `plugin_api_access_blocked` | 403 | Plan does not include Plugin API access |
| `plugin_not_supported_for_org_tokens` | 403 | Org key used on the Plugin API |
| `forbidden` | 403 | No access to the board |
| `vault_access_required` | 403 | Token lacks vault access |
| `api_endpoint_permission_denied` | 403 | Org key is not permitted to call this endpoint |
| `not_found` | 404 | Board or token not found, or outside the key's reach |
| `list_not_found` | 404 | List not found |
| `card_not_found` | 404 | Card not found |
| `item_not_found` | 404 | Checklist item not found |
| `no_checklist` | 404 | Card has no checklist |
| `revision_conflict` | 409 | Stale revision supplied |
| `list_exists` | 409 | List id already exists |
| `card_exists` | 409 | Card id already exists |
| `card_limit` | 409 | Plan card quota reached |
| `list_limit` | 409 | Plan list quota reached |
| `sandbox_key_limit` | 409 | Sandbox key cap reached |
| `webhook_limit` | 409 | Webhook cap reached |
| `invalid_projection` | 400 | Bad `projection` |
| `invalid_list_filter` | 400 | `listId` with `lists`, or empty `lists` |
| `invalid_images` | 400 | Bad `images` |
| `invalid_data` | 400 | Board replacement payload invalid |
| `invalid_card_patch` | 400 | Card patch failed validation |
| `invalid_card_title` | 400 | Card title has `<`, `>` or control characters |
| `invalid_list_title` | 400 | List title has `<`, `>` or control characters |
| `card_title_too_long` | 400 | Card title over 200 characters |
| `list_title_too_long` | 400 | List title over 80 characters |
| `invalid_attachment_url` | 400 | Attachment URL is not http(s) |
| `invalid_chevrons` | 400 | Bad title card `chevrons` |
| `invalid_filler_style` | 400 | Bad `fillerStyle` |
| `invalid_type` | 400 | Bad key type |
| `name_required` | 400 | Name or title empty |
| `name_reserved` | 400 | Reserved organisation key name |
| `bot_name_invalid` | 400 | Bot name empty |
| `avatar_invalid` | 400 | Bot avatar not a WebP data URL within 16 KiB |
| `text_required` | 400 | Comment empty or rejected |
| `invalid_webhook_url` | 400 | Webhook address refused |
| `webhook_unsupported_key` | 400 | Key would never receive events |
| `unknown_sandbox_scenario` | 400 | Sandbox only |
| `unknown_sandbox_persona` | 400 | Sandbox only |
| `reauth_required` | 401 | Web session too old (webhook setup) |
| `webhook_key_owner_required` | 403 | Only the key's member may set its webhook |
| `gone` | 410 | Removed `/api/tokens` endpoint |
| `content_length_required` | 411 | Compressed body without `Content-Length` |
| `images_too_large_to_embed` | 413 | Covers over 2 MiB with `images=embed` |
| `payload_too_large` | 413 | Request body too large |
| `payload_too_complex` | 413 | Too many objects or arrays in body |
| `unsupported_content_encoding` | 415 | Unsupported `Content-Encoding` |
| `upgrade_required` | 426 | `/events` fetched without a WebSocket |
| `rate_limited` | 429 | Request budget exceeded |
| `card_rate_limited` | 429 | More than 10 cards in 5 seconds |
| `too_many_streams` | 429 | Event stream cap reached |
| `webhook_busy` | 429 | Delivery already in flight |
| `server_busy` | 503 | Too many bodies being read; retried |
| `server_restarting` | 503 | Stream opened during a restart |
| `webhooks_unavailable` | 503 | Webhook test could not be sent |
| `http_error` | any | Client-side: non-JSON error response |
| `network_error` | - | Client-side: request or stream failed |
| `request_timeout` | - | Client-side: timed out |
| `invalid_response` | - | Client-side: unexpected response shape |
| `configuration_error` | - | Client-side: bad argument (`JokelboardConfigurationError`) |
