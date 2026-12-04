/** One combination: modifiers plus one key. `key` is canonical: lower-case single char or a named key. */
export interface KeyCombo {
  readonly mod: boolean; // unresolved; resolved against a Platform when matching or showing
  readonly ctrl: boolean;
  readonly alt: boolean;
  readonly shift: boolean;
  readonly meta: boolean;
  readonly key: string; // e.g. "k", "/", "?", "escape", "arrowup", "f5", "space", "comma"
}
