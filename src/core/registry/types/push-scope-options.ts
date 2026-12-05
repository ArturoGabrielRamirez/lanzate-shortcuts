export interface PushScopeOptions {
  /**
   * Default: false. When true, key presses never reach scopes below this one (global included): the scope is a
   * modal.
   */
  exclusive?: boolean | undefined;
}
