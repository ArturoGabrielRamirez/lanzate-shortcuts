import type { PushScopeOptions } from "../../core/registry/types/push-scope-options";

export type UseShortcutScopeOptions = PushScopeOptions & {
  /** Default: true. While false the scope is not pushed. */
  active?: boolean | undefined;
};
