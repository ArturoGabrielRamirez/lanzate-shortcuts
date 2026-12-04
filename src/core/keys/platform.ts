import type { NavigatorLike } from "./types/navigator-like";
import type { Platform } from "./types/platform";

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
