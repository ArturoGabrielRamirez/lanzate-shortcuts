import { GLOBAL_SCOPE } from "./constants/global-scope";
import type { ScopeFrame } from "./types/scope-frame";
import type { ScopeStack } from "./types/scope-stack";

/**
 * Stack of pushed scopes. `GLOBAL_SCOPE` is implicit at the bottom and cannot be popped. Each push has its own
 * token, so pushing the same id twice and popping in any order is correct.
 */
export function createScopeStack(): ScopeStack {
  let frames: readonly ScopeFrame[] = [];

  function push(scope: string, exclusive: boolean): () => boolean {
    const frame: ScopeFrame = { token: Symbol(scope), scope, exclusive };
    frames = [...frames, frame];
    return () => {
      const before = frames.length;
      frames = frames.filter((candidate) => candidate.token !== frame.token);
      return frames.length !== before;
    };
  }

  function getReachable(): readonly string[] {
    const reachable: string[] = [];
    for (let index = frames.length - 1; index >= 0; index -= 1) {
      const frame = frames[index];
      if (frame === undefined) continue;
      if (!reachable.includes(frame.scope)) reachable.push(frame.scope);
      // The topmost exclusive scope is the last one reachable: everything below it, global included, is cut.
      if (frame.exclusive) return reachable;
    }
    if (!reachable.includes(GLOBAL_SCOPE)) reachable.push(GLOBAL_SCOPE);
    return reachable;
  }

  function clear(): void {
    frames = [];
  }

  return { push, getReachable, clear };
}
