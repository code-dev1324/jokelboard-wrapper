"""Webhook signature verification."""

from __future__ import annotations

import hashlib
import hmac
import re
import time
from typing import Optional, Union


def verify_webhook_signature(
    secret: str,
    signature_header: Optional[str],
    raw_body: Union[str, bytes],
    tolerance_seconds: int = 300,
) -> bool:
    """Verify an ``X-Jokelboard-Signature`` header against the exact bytes received."""
    match = re.fullmatch(r"t=([0-9]+),v1=([0-9a-f]{64})", signature_header or "")
    if not secret or not match:
        return False
    t, v1 = match.groups()
    if abs(time.time() - int(t)) > tolerance_seconds:
        return False
    body = raw_body.encode() if isinstance(raw_body, str) else raw_body
    expected = hmac.new(secret.encode(), t.encode() + b"." + body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, v1)
