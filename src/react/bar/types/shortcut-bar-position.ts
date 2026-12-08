/**
 * Where the bar sits. `"bottom"` is fixed at the bottom center, `"bottom-start"` and `"bottom-end"` are fixed at the
 * bottom corners (logical, so they flip in RTL), `"static"` applies no positioning at all (normal flow).
 */
export type ShortcutBarPosition = "bottom" | "bottom-start" | "bottom-end" | "static";
