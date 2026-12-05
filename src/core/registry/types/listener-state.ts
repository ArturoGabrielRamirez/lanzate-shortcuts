import type { Dispatcher } from "./dispatcher";

/** Shared state of the document listener. Lives on `globalThis` under `LISTENER_KEY`. */
export interface ListenerState {
  /** Dispatchers in attach order (a `Set` keeps insertion order). */
  readonly dispatchers: Set<Dispatcher>;
  /** The single `keydown` handler. Created once per state, added to and removed from `document`. */
  readonly listener: (event: KeyboardEvent) => void;
  /** The document the listener is currently added to, or `undefined` when it is not attached. */
  target: Document | undefined;
}
