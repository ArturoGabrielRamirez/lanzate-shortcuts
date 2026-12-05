/** Scope ids are free strings, but never empty. */
export function assertScopeId(scope: unknown): asserts scope is string {
  if (typeof scope !== "string" || scope === "") {
    throw new Error(
      `[lanzate-shortcuts] Invalid scope ${JSON.stringify(scope)}: a scope id must be a non-empty string.`,
    );
  }
}
