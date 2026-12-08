// React adapter: hooks and components built on top of the core.
export { ShortcutProvider, useShortcutRegistry } from "./registry-context";
export type { ShortcutProviderProps } from "./types/shortcut-provider-props";
export { useShortcut } from "./use-shortcut";
export { useShortcutScope } from "./use-shortcut-scope";
export type { UseShortcutScopeOptions } from "./types/use-shortcut-scope-options";
export { useShortcuts } from "./use-shortcuts";
export type { UseShortcutsOptions } from "./types/use-shortcuts-options";
export { useHintMode } from "./use-hint-mode";
export type { UseHintModeResult } from "./types/use-hint-mode-result";
export { usePlatform } from "./use-platform";
export { ShortcutHint } from "./hint/shortcut-hint";
export type { ShortcutHintProps } from "./hint/types/shortcut-hint-props";
export type { HintContent } from "./hint/types/hint-content";
export type { HintSize } from "./hint/types/hint-size";
export type { HintVariant } from "./hint/types/hint-variant";
export type { HintHideBelow } from "./hint/types/hint-hide-below";
