import type { ListenerState } from "./listener-state";

/** `globalThis` seen as a bag of symbol-keyed slots. */
export type ListenerHolder = Record<symbol, ListenerState | undefined>;
