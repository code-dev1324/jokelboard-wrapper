# jokelboard-wrapper

Unofficial API wrappers for [Jokelboard](https://jokelboard.com), available in JavaScript, TypeScript, and Python.

## Packages

| Package | Language | Install |
|---------|----------|---------|
| [`packages/typescript`](./packages/typescript) | TypeScript (strict, ESM + CJS) | `npm install @yeetgodpro1324/jokelboard-ts` |
| [`packages/js`](./packages/js) | JavaScript (ESM, no build step) | `npm install @yeetgodpro1324/jokelboard-js` |
| [`packages/python`](./packages/python) | Python 3.10+ | `pip install jokelboard` |

## Quick start

**TypeScript / JavaScript**
```ts
import { JokelboardClient } from '@yeetgodpro1324/jokelboard-ts';

const client = new JokelboardClient({ token: 'jkb_...' });

const boards = await client.listBoards();
const card = await client.createCard('board-id', 'list-id', 'My card');
await client.addComment('board-id', card.id, 'Hello!');
```

**Python**
```python
from jokelboard import JokelboardClient

with JokelboardClient(token="jkb_...") as client:
    boards = client.list_boards()
    card = client.create_card("board-id", "list-id", "My card")
    client.add_comment("board-id", card["id"], "Hello!")
```

## Documentation

- [Authentication](./docs/authentication.md)
- [Token compatibility](./docs/token-compatibility.md) — which token types can reach the Programmatic API vs. the Plugin API
- [Error handling](./docs/error-handling.md)
- [API reference](./docs/api-reference.md)
- [Examples](./docs/examples/)

## API coverage

| Feature | Supported |
|---------|-----------|
| Boards (list, get with filters, revision probe, replace) | ✅ |
| Lists (create) | ✅ |
| Cards (create, update, patch, move, link, comment) | ✅ |
| Vault (list, vault, restore, purge) | ✅ |
| Events (WebSocket stream, webhook signature check) | ✅ |
| Sandbox API | ✅ |
| Board / profile / org tokens, bot config | ⚠️ needs a web session, see [API reference](./docs/api-reference.md#tokens) |
| Plugin API (checklist) | ✅ — **not available to org tokens**, see [token compatibility](./docs/token-compatibility.md) |
| Auto-retry on rate limit | ✅ |
| Revision conflict error | ✅ |

## License

MIT
