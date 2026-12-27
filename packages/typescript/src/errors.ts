export type ErrorCode =
  | 'api_token_required'
  | 'invalid_api_token'
  | 'api_scope_required'
  | 'insufficient_scope'
  | 'api_access_blocked'
  | 'plugin_api_access_blocked'
  | 'plugin_not_supported_for_org_tokens'
  | 'forbidden'
  | 'vault_access_required'
  | 'api_endpoint_permission_denied'
  | 'not_found'
  | 'list_not_found'
  | 'card_not_found'
  | 'item_not_found'
  | 'no_checklist'
  | 'revision_conflict'
  | 'list_exists'
  | 'card_exists'
  | 'card_limit'
  | 'list_limit'
  | 'invalid_projection'
  | 'invalid_list_filter'
  | 'invalid_images'
  | 'images_too_large_to_embed'
  | 'card_rate_limited'
  | 'rate_limited'
  | 'upgrade_required'
  | 'too_many_streams'
  | 'server_restarting'
  | 'webhook_key_owner_required'
  | 'invalid_webhook_url'
  | 'webhook_unsupported_key'
  | 'webhook_busy'
  | 'webhooks_unavailable'
  | 'reauth_required'
  | 'webhook_limit'
  | 'payload_too_large'
  | 'payload_too_complex'
  | 'content_length_required'
  | 'unsupported_content_encoding'
  | 'server_busy'
  | 'invalid_data'
  | 'invalid_card_patch'
  | 'invalid_card_title'
  | 'invalid_list_title'
  | 'card_title_too_long'
  | 'list_title_too_long'
  | 'invalid_attachment_url'
  | 'invalid_chevrons'
  | 'invalid_filler_style'
  | 'invalid_type'
  | 'name_required'
  | 'name_reserved'
  | 'bot_name_invalid'
  | 'avatar_invalid'
  | 'text_required'
  | 'gone'
  | 'unknown_sandbox_scenario'
  | 'unknown_sandbox_persona'
  | 'sandbox_key_limit'
  | 'http_error'
  | 'network_error'
  | 'request_timeout'
  | 'invalid_response'
  | 'configuration_error'
  | (string & {});

export interface ErrorContext {
  method?: string | null;
  path?: string | null;
}

export interface ErrorJSON {
  name: string;
  message: string;
  code: string;
  status: number | null;
  method: string | null;
  path: string | null;
  retryable: boolean;
}

export class JokelboardError extends Error {
  readonly code: ErrorCode;
  readonly status: number | null;
  readonly raw: unknown;
  readonly method: string | null;
  readonly path: string | null;
  readonly retryable: boolean;

  constructor(code: ErrorCode, message: string, status: number | null, raw?: unknown, context: ErrorContext = {}) {
    super(message);
    this.name = 'JokelboardError';
    this.code = code;
    this.status = status ?? null;
    this.raw = raw ?? null;
    this.method = context.method ?? null;
    this.path = context.path ?? null;
    this.retryable = status === null || status === 429 || status >= 500 || code === 'revision_conflict';
  }

  toJSON(): ErrorJSON {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      status: this.status,
      method: this.method,
      path: this.path,
      retryable: this.retryable,
    };
  }
}

export class JokelboardConfigurationError extends Error {
  readonly code = 'configuration_error';
  readonly retryable = false;

  constructor(message: string) {
    super(message);
    this.name = 'JokelboardConfigurationError';
  }

  toJSON() {
    return { name: this.name, message: this.message, code: this.code, retryable: false };
  }
}

export class RateLimitError extends JokelboardError {
  readonly retryAfter: number;

  constructor(message: string, retryAfter: number, raw?: unknown, context?: ErrorContext, code: ErrorCode = 'rate_limited') {
    super(code, message, 429, raw, context);
    this.name = 'RateLimitError';
    this.retryAfter = retryAfter;
  }
}

export class RevisionConflictError extends JokelboardError {
  readonly currentRevision: number | null;

  constructor(message: string, currentRevision: number | null, raw?: unknown, context?: ErrorContext) {
    super('revision_conflict', message, 409, raw, context);
    this.name = 'RevisionConflictError';
    this.currentRevision = currentRevision;
  }
}
