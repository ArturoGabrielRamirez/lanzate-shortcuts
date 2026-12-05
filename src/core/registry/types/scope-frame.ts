/** One pushed scope. `token` makes each push independent, so the same id can be pushed twice. */
export interface ScopeFrame {
  readonly token: symbol;
  readonly scope: string;
  readonly exclusive: boolean;
}
