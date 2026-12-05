/**
 * Internal hooks for the shared document listener (stage 5). `onFirstRegister` runs when the registry goes from no
 * shortcuts to one; `onEmpty` when it goes back to none (last unregister or `dispose`). Not public.
 */
export interface RegistryHooks {
  onFirstRegister?: (() => void) | undefined;
  onEmpty?: (() => void) | undefined;
}
