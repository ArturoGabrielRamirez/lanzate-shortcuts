export interface ScopeStack {
  /** Returns a pop function bound to this push. It returns true only when it removed the frame (idempotent). */
  push(scope: string, exclusive: boolean): () => boolean;
  /** Reachable scopes, top first, without duplicates; cut after the topmost exclusive scope. */
  getReachable(): readonly string[];
  clear(): void;
}
