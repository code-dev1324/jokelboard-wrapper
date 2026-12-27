export type TokenScope = 'boards:read' | 'boards:write' | 'plugin:checklist';
export type TokenKind = 'board' | 'profile' | 'org';
export type TokenType = 'programmatic' | 'plugin';
export type DescriptionMode = 'plain' | 'markdown' | 'fields';
export type DescriptionSize = 'small' | 'normal' | 'large';
export type DateType = 'due' | 'static' | 'employee';
export type CommentKind = 'comment' | 'docucomment';
/** `checkbox` and `text` are documented by the API. Newer field types pass through as strings. */
export type FieldPresetType = 'checkbox' | 'text' | (string & {});
export type BoardProjection = 'full' | 'cards';
export type ImageMode = 'embed' | 'refs';
export type ReactionEmoji = '👍' | '🎉' | '👀' | '✅' | '🚀' | '🔥';

export interface Label {
  id?: string;
  name: string;
  color?: string;
  twoTone?: boolean;
  borderColor?: string;
}

export interface ChecklistItem {
  id?: string;
  text: string;
  done: boolean;
}

export interface Checklist {
  items: ChecklistItem[];
}

export interface Attachment {
  id?: string;
  name: string;
  url: string;
}

export interface DueDate {
  iso?: string;
  in?: string;
  overdue?: boolean;
}

export interface Comment {
  id: string;
  author: string;
  authorSub?: string;
  botTokenId?: string;
  botOrgId?: string;
  text: string;
  ts: number;
  kind?: CommentKind;
  /** Read-only: an API key cannot add or remove reactions. */
  reactions?: Partial<Record<ReactionEmoji, string[]>>;
}

/** `data` is present when the board embeds covers; otherwise the cover is a reference (`mediaId`). */
export interface CardImage {
  data?: string;
  mediaId?: string;
  mime?: string;
  w: number;
  h: number;
  bytes: number;
}

export interface BoardCard {
  id: string;
  kind?: 'filler' | 'title' | (string & {});
  /** Title cards only; omitted means shown. */
  chevrons?: boolean;
  /** Filler cards only; omitted means `text`. */
  fillerStyle?: 'line' | 'text';
  ticket?: string;
  createdAt?: number;
  title: string;
  categoryId?: string;
  severity?: string;
  description?: string;
  descriptionMode?: DescriptionMode;
  descriptionSize?: DescriptionSize;
  fieldValues?: Record<string, string>;
  labels?: Label[];
  assignees?: string[];
  comments?: Comment[];
  checklist?: Checklist;
  attachments?: Attachment[];
  due?: DueDate | null;
  dateType?: DateType;
  dueJoin?: { iso: string } | null;
  dueDepart?: { iso: string } | null;
  image?: CardImage | null;
  components?: Record<string, boolean>;
  vaultedAt?: number;
  vaultedBy?: string | null;
}

export interface BoardList {
  id: string;
  title: string;
  cards: BoardCard[];
  vaultedCards?: BoardCard[];
  /** Display order only; absent means unsorted. */
  sort?: 'newest' | 'oldest' | 'alpha';
}

export interface BoardData {
  title?: string;
  lists: BoardList[];
  presets?: {
    labels?: Array<{ id: string; name: string; color: string; twoTone?: boolean; borderColor?: string }>;
    checklists?: Array<{ id: string; name: string; items: string[] }>;
    fields?: Array<{ id: string; name: string; type: FieldPresetType }>;
    cardCategory?: {
      name: string;
      defaultOptionId: string;
      options: Array<{ id: string; label: string; color: string }>;
    };
    cards?: { default?: Record<string, unknown>; templates?: Array<Record<string, unknown>> };
  };
  [key: string]: unknown;
}

export interface BoardSummary {
  id: string;
  workspace: string;
  name: string;
  title: string;
  created_at: number;
  updated_at: number;
  revision: number;
  url: string;
}

export interface Board extends BoardSummary {
  data: BoardData;
  /** How a `full` read carries cover images. */
  images?: ImageMode;
}

export interface BoardRevision {
  id: string;
  revision: number;
  updated_at: number;
}

export interface Token {
  id: string;
  kind: TokenKind;
  name: string;
  tokenPrefix: string;
  scopes: TokenScope[];
  boardId: string | null;
  orgId: string | null;
  createdBySub: string | null;
  created_at: number;
  last_used_at: number | null;
  bot: { name: string; avatarUrl: string | null } | null;
  /** Organisation keys only: `null` means unrestricted. */
  endpointPermissions?: string[] | null;
}

export interface Organisation {
  id: string;
  name: string;
}

/** Board and profile keys return `user`; organisation keys return `organisation` instead. */
export type MeResponse =
  | { user: MeUser; organisation?: undefined; token: Token }
  | { organisation: Organisation; user?: undefined; token: Token };

export interface MeUser {
  sub: string;
  username: string;
  displayName: string;
  picture: string;
  tier: string;
}

export interface VaultedCard {
  id: string;
  title: string;
  vaultedAt: number;
  vaultedBy: string | null;
}

export interface VaultEntry {
  listId: string;
  listTitle: string;
  cards: VaultedCard[];
}

export interface PluginCard {
  id: string;
  title: string;
  checklist?: Checklist;
}

export interface PluginList {
  id: string;
  title: string;
  cards: PluginCard[];
}

export interface PluginBoard {
  id: string;
  name: string;
  lists: PluginList[];
}

export interface CreatedCard {
  id: string;
  ticket?: string;
  createdAt: number;
  title: string;
  categoryId?: string;
}

export interface CardLink {
  cardId: string;
  listId: string;
  boardId: string;
  canonical: boolean;
  path: string;
  url: string;
}

export interface CardMatch {
  card: BoardCard;
  list: BoardList;
}

// ---- Request option types ----

export interface CreateCardOptions {
  categoryId?: string;
  description?: string;
  descriptionMode?: DescriptionMode;
  descriptionSize?: DescriptionSize;
  id?: string;
  kind?: 'filler';
  dateType?: DateType;
  labels?: Label[];
  assignees?: string[];
  due?: { iso: string } | null;
  dueJoin?: { iso: string } | null;
  dueDepart?: { iso: string } | null;
  checklist?: Checklist;
  attachments?: Attachment[];
}

export interface UpdateCardFields {
  title?: string;
  description?: string;
  descriptionMode?: DescriptionMode;
  descriptionSize?: DescriptionSize;
  fieldValues?: Record<string, string> | null;
  categoryId?: string;
  labels?: Label[];
  assignees?: string[];
  dateType?: DateType;
  due?: { iso: string } | null;
  dueJoin?: { iso: string } | null;
  dueDepart?: { iso: string } | null;
  checklist?: Checklist;
  attachments?: Attachment[];
}

export interface GetBoardOptions {
  /** `cards` drops comments, attachments, covers, vaulted cards and presets. */
  projection?: BoardProjection;
  /** Do not combine with `lists`. */
  listId?: string;
  lists?: string[];
  images?: ImageMode;
}

export interface CreateListOptions {
  id?: string;
}

export interface BoardChangedEvent {
  id: string;
  type: 'board.changed';
  boardId: string;
  revision: number;
  at: number;
}

export interface EventStreamOptions {
  onEvent(event: BoardChangedEvent): void;
  /** Runs after every (re)connect. Nothing is replayed, so re-check board revisions here. */
  onOpen?(): void;
  onError?(error: Error): void;
  /** Runs once, when the stream stops for good. */
  onClose?(code: number): void;
  /** Defaults to `globalThis.WebSocket` (Node 22+). On older Node pass the `ws` package. */
  webSocketImpl?: unknown;
  /** First reconnect delay in ms (default 1000), doubling up to 60s. */
  reconnectDelay?: number;
}

export interface EventStream {
  close(): void;
}

export interface AddCommentOptions {
  kind?: CommentKind;
}

export interface MoveCardOptions {
  position?: number;
}

export interface RestoreCardOptions {
  toListId?: string;
  position?: number;
}

export interface BotConfig {
  name?: string | null;
  avatar?: string | null;
}

export type PatchCardFn = (
  card: BoardCard,
  list: BoardList,
  board: Board,
) => UpdateCardFields | Promise<UpdateCardFields>;

export interface WithFreshRevisionContext {
  revision: number;
  board: Board;
  boardClient: BoardClientInterface;
  attempt: number;
}

export interface ClientOptions {
  token: string;
  defaultBoardId?: string | null;
  baseUrl?: string;
  timeout?: number;
  retryOnRateLimit?: boolean;
  maxRetries?: number;
  maxConflictRetries?: number;
  fetchImpl?: typeof fetch | null;
  /** Extra request headers, e.g. `X-Sandbox-Persona`. `Authorization` cannot be overridden. */
  headers?: Record<string, string>;
}

// Structural interface for BoardClient (avoids circular import in types file)
export interface BoardClientInterface {
  readonly id: string;
  get(options?: GetBoardOptions): Promise<Board>;
  replace(boardData: BoardData, revision?: number): Promise<Board>;
  withFreshRevision(
    operation: (ctx: WithFreshRevisionContext) => Promise<unknown>,
    options?: { retries?: number },
  ): Promise<unknown>;
}
