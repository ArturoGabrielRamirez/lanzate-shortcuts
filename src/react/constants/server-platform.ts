import type { Platform } from "../../core/keys/types/platform";

/** Platform used on the server and in the hydration render, so `⌘` vs `Ctrl` cannot mismatch. */
export const SERVER_PLATFORM: Platform = "other";
