from __future__ import annotations

from typing import Any, Literal, Optional

#: Known API and client error codes. ``JokelboardError.code`` stays a plain ``str``
#: so that codes added by the API later still come through.
ErrorCode = Literal[
    "api_token_required", "invalid_api_token", "api_scope_required", "insufficient_scope",
    "api_access_blocked", "plugin_api_access_blocked", "plugin_not_supported_for_org_tokens",
    "forbidden", "vault_access_required", "api_endpoint_permission_denied", "not_found",
    "list_not_found", "card_not_found", "item_not_found", "no_checklist", "revision_conflict",
    "list_exists", "card_exists", "card_limit", "list_limit", "invalid_projection",
    "invalid_list_filter", "invalid_images", "images_too_large_to_embed", "card_rate_limited",
    "rate_limited", "upgrade_required", "too_many_streams", "server_restarting",
    "webhook_key_owner_required", "invalid_webhook_url", "webhook_unsupported_key",
    "webhook_busy", "webhooks_unavailable", "reauth_required", "webhook_limit",
    "payload_too_large", "payload_too_complex", "content_length_required",
    "unsupported_content_encoding", "server_busy", "invalid_data", "invalid_card_patch",
    "invalid_card_title", "invalid_list_title", "card_title_too_long", "list_title_too_long",
    "invalid_attachment_url", "invalid_chevrons", "invalid_filler_style", "invalid_type",
    "name_required", "name_reserved", "bot_name_invalid", "avatar_invalid", "text_required",
    "gone", "unknown_sandbox_scenario", "unknown_sandbox_persona", "sandbox_key_limit",
    "http_error", "network_error", "request_timeout", "invalid_response", "configuration_error",
]


class JokelboardConfigurationError(ValueError):
    """Raised for invalid constructor arguments or missing required values."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.code = "configuration_error"
        self.retryable = False

    def to_dict(self) -> dict[str, Any]:
        return {"name": self.__class__.__name__, "message": str(self), "code": self.code, "retryable": False}

    def __repr__(self) -> str:
        return f"JokelboardConfigurationError({str(self)!r})"


class JokelboardError(Exception):
    """Base exception for all Jokelboard API errors."""

    def __init__(
        self,
        code: str,
        message: str,
        status: Optional[int],
        raw: object = None,
        *,
        method: Optional[str] = None,
        path: Optional[str] = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.status = status
        self.raw = raw
        self.method = method
        self.path = path
        self.retryable = (
            status is None
            or status == 429
            or status >= 500
            or code == "revision_conflict"
        )

    def to_dict(self) -> dict[str, Any]:
        return {
            "name": self.__class__.__name__,
            "message": str(self),
            "code": self.code,
            "status": self.status,
            "method": self.method,
            "path": self.path,
            "retryable": self.retryable,
        }

    def __repr__(self) -> str:
        return f"{self.__class__.__name__}(code={self.code!r}, status={self.status})"


class RateLimitError(JokelboardError):
    """Raised when the API returns 429 and retries are exhausted."""

    def __init__(
        self,
        message: str,
        retry_after: int,
        raw: object = None,
        *,
        method: Optional[str] = None,
        path: Optional[str] = None,
        code: str = "rate_limited",
    ) -> None:
        super().__init__(code, message, 429, raw, method=method, path=path)
        self.retry_after = retry_after


class RevisionConflictError(JokelboardError):
    """Raised on a 409 revision_conflict — re-fetch the board and retry."""

    def __init__(
        self,
        message: str,
        current_revision: Optional[int],
        raw: object = None,
        *,
        method: Optional[str] = None,
        path: Optional[str] = None,
    ) -> None:
        super().__init__("revision_conflict", message, 409, raw, method=method, path=path)
        self.current_revision = current_revision
