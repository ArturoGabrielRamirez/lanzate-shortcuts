export interface UseShortcutsOptions {
  /**
   * Default: true. When true the list holds the shortcuts that can fire right now (`getActiveShortcuts`); when
   * false it holds every registered shortcut (`getShortcuts`).
   */
  activeOnly?: boolean | undefined;
}
