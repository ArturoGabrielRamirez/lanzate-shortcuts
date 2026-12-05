export interface ShortcutWarning {
  readonly code: "duplicate-shortcut" | "invalid-selector";
  readonly message: string;
}
