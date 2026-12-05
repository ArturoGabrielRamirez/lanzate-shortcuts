/** Fields a test may set; everything else gets a neutral default (a plain "a" press with no modifiers). */
export interface KeyEventInit {
  key?: string;
  code?: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  metaKey?: boolean;
  repeat?: boolean;
  isComposing?: boolean;
  keyCode?: number;
  defaultPrevented?: boolean;
  target?: unknown;
  composedPath?: () => readonly unknown[];
  altGraph?: boolean;
}
