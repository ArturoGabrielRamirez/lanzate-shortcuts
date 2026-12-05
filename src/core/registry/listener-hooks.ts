import { attachDispatcher } from "./listener";
import type { RegistryHooks } from "./types/registry-hooks";

/**
 * Hooks that connect one registry to the shared document listener: attach on its first registration, detach when it
 * empties. One set of hooks per registry (it remembers its own detach function). Internal.
 */
export function createListenerHooks(): RegistryHooks {
  let detach: (() => void) | undefined;
  return {
    onFirstRegister(dispatch) {
      detach?.();
      detach = attachDispatcher(dispatch);
    },
    onEmpty() {
      detach?.();
      detach = undefined;
    },
  };
}
