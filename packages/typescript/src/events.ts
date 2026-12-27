import { JokelboardConfigurationError, JokelboardError } from './errors.js';
import type { EventStream, EventStreamOptions } from './types.js';

const MAX_DELAY = 60_000;
/** Close codes after which reconnecting cannot help: fix the client, key or plan first. */
const FATAL_CODES = new Set([1008, 1009, 4401, 4403]);

interface SocketLike {
  onmessage: ((event: { data: unknown }) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onclose: ((event: { code: number }) => void) | null;
  close(): void;
}

type SocketCtor = new (url: string, options: { headers: Record<string, string> }) => SocketLike;

export function openEventStream(
  url: string,
  headers: Record<string, string>,
  probe: () => Promise<unknown>,
  options: EventStreamOptions,
): EventStream {
  const Socket = (options.webSocketImpl ?? (globalThis as { WebSocket?: unknown }).WebSocket) as SocketCtor | undefined;
  if (typeof Socket !== 'function') {
    throw new JokelboardConfigurationError('No WebSocket available. Pass webSocketImpl or use Node 22+.');
  }
  if (typeof options.onEvent !== 'function') {
    throw new JokelboardConfigurationError('onEvent must be a function.');
  }

  const firstDelay = options.reconnectDelay ?? 1000;
  let delay = firstDelay;
  let socket: SocketLike | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let closed = false;

  const finish = (code: number) => {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    options.onClose?.(code);
  };

  const retry = () => {
    if (closed) return;
    // Jitter keeps many clients from reconnecting in the same instant.
    timer = setTimeout(connect, delay * (0.5 + Math.random() / 2));
    delay = Math.min(delay * 2, MAX_DELAY);
  };

  function connect(): void {
    let greeted = false;
    socket = new Socket!(url, { headers });
    socket.onerror = () => {
      options.onError?.(new JokelboardError('network_error', 'Event stream connection error.', null));
    };
    socket.onmessage = ({ data }) => {
      let message: { type?: string };
      try {
        message = JSON.parse(String(data));
      } catch {
        return;
      }
      try {
        if (message.type === 'hello') {
          greeted = true;
          delay = firstDelay;
          options.onOpen?.();
        } else if (message.type === 'board.changed') {
          options.onEvent(message as never);
        }
      } catch (err) {
        options.onError?.(err as Error);
      }
    };
    socket.onclose = ({ code }) => {
      if (closed) return;
      if (FATAL_CODES.has(code)) return finish(code);
      if (greeted) return retry();
      probe().then(retry, (err: JokelboardError) => {
        options.onError?.(err);
        if (err.status === 401 || err.status === 403) finish(code);
        else retry();
      });
    };
  }

  connect();

  return {
    close() {
      if (closed) return;
      socket?.close();
      finish(1000);
    },
  };
}
