/** "mac" shows ⌘ and resolves `mod` to Meta. "other" shows Ctrl and resolves `mod` to Control. */
export type Platform = "mac" | "other";

interface NavigatorLike {
  readonly userAgentData?: { readonly platform?: string | undefined } | undefined;
  readonly platform?: string | undefined;
  readonly userAgent?: string | undefined;
}

/**
 * Detects the platform. Returns "other" when there is no `navigator` (SSR). Pure and cheap; do not call it
 * during a hydration render, because the server cannot know the answer.
 */
export function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "other";
  const nav = navigator as NavigatorLike;
  const source = nav.userAgentData?.platform || nav.platform || nav.userAgent || "";
  return /mac|iphone|ipad|ipod/i.test(source) ? "mac" : "other";
}
