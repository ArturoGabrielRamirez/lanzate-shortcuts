/**
 * Hide the component on small screens. Pure CSS, so there is no hydration difference.
 * `"touch"` is not a width: it means a device with a coarse pointer and no hover (phones, tablets).
 * `"sm"`, `"md"` and `"lg"` mean narrower than 640, 768 and 1024 px.
 */
export type HintHideBelow = "never" | "touch" | "sm" | "md" | "lg";
