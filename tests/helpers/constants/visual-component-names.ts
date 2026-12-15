/** The public components of the react entry (stage 7 packaging proof). */
export const PUBLIC_COMPONENTS: readonly string[] = [
  "ShortcutHint",
  "ShortcutBadge",
  "WithShortcut",
  "ShortcutTooltip",
  "ShortcutBar",
  "ShortcutModeToggle",
  "ShortcutModeCycle",
  "ShortcutModeSelect",
];

/** Private pieces that must never leak through the react entry. */
export const PRIVATE_EXPORTS: readonly string[] = ["useModeControl", "useTooltipState", "ModeIcon"];
