import { useSyncExternalStore } from "react";
import type { Platform } from "../core/keys/types/platform";
import { SERVER_PLATFORM } from "./constants/server-platform";
import { useShortcutRegistry } from "./registry-context";

function subscribeToNothing(): () => void {
  // The platform never changes while the page is open.
  return () => undefined;
}

function getServerPlatform(): Platform {
  return SERVER_PLATFORM;
}

/**
 * `"other"` on the server and in the hydration render, then the registry's platform (detected, or the `platform`
 * option) once the client has hydrated. A client-only render shows the real platform at once, because there is
 * no server markup to match.
 */
export function usePlatform(): Platform {
  const registry = useShortcutRegistry();
  return useSyncExternalStore(subscribeToNothing, registry.getPlatform, getServerPlatform);
}
