/**
 * Where `WithShortcut` puts the hint. `"end"` is in flow after the element (no wrapper). The four corners overlay a
 * single-key badge on that corner of the element (`"start"` and `"end"` are logical, so they flip in RTL).
 */
export type WithShortcutPlacement = "end" | "top-start" | "top-end" | "bottom-start" | "bottom-end";
