"""Board change events over a WebSocket. Mirrors the TypeScript/JavaScript ``events`` module."""

from __future__ import annotations

import json
import random
import time
from typing import Any, Callable, Iterator, Optional

from .errors import JokelboardConfigurationError, JokelboardError

MAX_DELAY = 60.0
# Close codes after which reconnecting cannot help: fix the client, key or plan first.
FATAL_CODES = {1008, 1009, 4401, 4403}


def iter_events(
    url: str,
    headers: dict[str, str],
    probe: Callable[[], Any],
    *,
    on_open: Optional[Callable[[], None]] = None,
    reconnect_delay: float = 1.0,
    connect: Optional[Callable[..., Any]] = None,
) -> Iterator[Any]:
    """Yield ``board.changed`` events until the caller stops or the key stops being usable."""
    if connect is None:
        try:
            from websockets.sync.client import connect
        except ImportError as exc:
            raise JokelboardConfigurationError(
                "Event streaming needs websockets: pip install 'jokelboard[events]'"
            ) from exc

    delay = reconnect_delay
    while True:
        greeted = False
        try:
            with connect(url, additional_headers=headers) as socket:
                for raw in socket:
                    try:
                        message = json.loads(raw)
                    except ValueError:
                        continue
                    if message.get("type") == "hello":
                        greeted = True
                        delay = reconnect_delay
                        if on_open:
                            on_open()
                    elif message.get("type") == "board.changed":
                        yield message
            code = getattr(socket, "close_code", None)
        except Exception as exc:
            # Only connection trouble is retried; errors raised by callbacks propagate.
            if not _is_connection_error(exc):
                raise
            received = getattr(exc, "rcvd", None)
            code = getattr(received, "code", None)

        if code in FATAL_CODES:
            raise JokelboardError("network_error", f"Event stream closed with code {code}.", None)
        if not greeted:
            # A refused handshake: ask REST why, and stop if the key is the problem.
            try:
                probe()
            except JokelboardError as err:
                if err.status in (401, 403):
                    raise

        # Jitter keeps many clients from reconnecting in the same instant.
        time.sleep(delay * (0.5 + random.random() / 2))
        delay = min(delay * 2, MAX_DELAY)


def _is_connection_error(exc: Exception) -> bool:
    if isinstance(exc, (OSError, EOFError, TimeoutError)):
        return True
    return type(exc).__module__.split(".")[0] == "websockets"
