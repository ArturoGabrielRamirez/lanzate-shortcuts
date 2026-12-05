/**
 * Key of the process-global listener state on `globalThis`. Versioned: if the shape of the stored state ever changes
 * the key becomes `.../v2`, so two installed versions never read each other's state with the wrong shape.
 */
export const LISTENER_KEY = Symbol.for("lanzate-shortcuts/listener/v1");
