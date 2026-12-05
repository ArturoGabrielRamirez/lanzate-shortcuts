/**
 * The subset of KeyboardEvent the engine reads. Lets tests and non-DOM sources call `dispatch` directly.
 * No DOM types: `target` is `unknown` and is narrowed by duck typing, so consumers on a Node-only `lib` need
 * nothing extra. A real `KeyboardEvent` satisfies it.
 */
export interface ShortcutKeyEvent {
  readonly key: string;
  readonly code: string;
  readonly ctrlKey: boolean;
  readonly altKey: boolean;
  readonly shiftKey: boolean;
  readonly metaKey: boolean;
  readonly repeat: boolean;
  readonly isComposing: boolean;
  readonly keyCode?: number | undefined; // 229 means IME
  readonly defaultPrevented?: boolean | undefined;
  readonly target: unknown;
  composedPath?(): readonly unknown[];
  getModifierState?(key: string): boolean;
  preventDefault(): void;
  /** Optional: lets a handler stop the event from reaching other listeners. */
  stopPropagation?(): void;
}
