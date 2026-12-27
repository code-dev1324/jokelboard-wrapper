// Board change events over a WebSocket. Mirrors packages/typescript/src/events.ts.
import { JokelboardConfigurationError, JokelboardError } from "./errors.js";
const MAX_DELAY = 6e4;
/** Close codes after which reconnecting cannot help: fix the client, key or plan first. */
const FATAL_CODES = /* @__PURE__ */ new Set([1008, 1009, 4401, 4403]);
function openEventStream(url, headers, probe, options) {
  const Socket = options.webSocketImpl ?? globalThis.WebSocket;
  if (typeof Socket !== "function") {
    throw new JokelboardConfigurationError("No WebSocket available. Pass webSocketImpl or use Node 22+.");
  }
  if (typeof options.onEvent !== "function") {
    throw new JokelboardConfigurationError("onEvent must be a function.");
  }
  const firstDelay = options.reconnectDelay ?? 1e3;
  let delay = firstDelay;
  let socket = null;
  let timer;
  let closed = false;
  const finish = (code) => {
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
  function connect() {
    let greeted = false;
    socket = new Socket(url, { headers });
    socket.onerror = () => {
      options.onError?.(new JokelboardError("network_error", "Event stream connection error.", null));
    };
    socket.onmessage = ({ data }) => {
      let message;
      try {
        message = JSON.parse(String(data));
      } catch {
        return;
      }
      try {
        if (message.type === "hello") {
          greeted = true;
          delay = firstDelay;
          options.onOpen?.();
        } else if (message.type === "board.changed") {
          options.onEvent(message);
        }
      } catch (err) {
        options.onError?.(err);
      }
    };
    socket.onclose = ({ code }) => {
      if (closed) return;
      if (FATAL_CODES.has(code)) return finish(code);
      if (greeted) return retry();
      // A refused handshake: ask REST why before retrying.
      probe().then(retry, (err) => {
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
      finish(1e3);
    }
  };
}
export {
  openEventStream
};
