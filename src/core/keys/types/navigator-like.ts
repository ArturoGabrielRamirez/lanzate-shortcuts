export interface NavigatorLike {
  readonly userAgentData?: { readonly platform?: string | undefined } | undefined;
  readonly platform?: string | undefined;
  readonly userAgent?: string | undefined;
}
