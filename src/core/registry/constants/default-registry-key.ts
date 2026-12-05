/**
 * Key of the process-global default registry on `globalThis`. Versioned: if the shape of the stored value ever
 * changes the key becomes `.../v2`, so two installed versions never read each other's state with the wrong shape.
 */
export const DEFAULT_REGISTRY_KEY = Symbol.for("lanzate-shortcuts/default-registry/v1");
