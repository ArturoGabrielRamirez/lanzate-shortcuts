import type { Dispatcher } from "./dispatcher";

/**
 * Internal hooks for the shared document listener. `onFirstRegister` runs when the registry goes from no shortcuts
 * to one (it receives the registry's `dispatch`); `onEmpty` when it goes back to none (last unregister or
 * `dispose`). Not public.
 */
export interface RegistryHooks {
  onFirstRegister?: ((dispatch: Dispatcher) => void) | undefined;
  onEmpty?: (() => void) | undefined;
}
