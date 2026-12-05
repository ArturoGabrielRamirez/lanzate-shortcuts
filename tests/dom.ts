import { GlobalRegistrator } from "@happy-dom/global-registrator";

// Opt-in DOM for tests that need document, window or KeyboardEvent. Core tests do not import this, so they run the
// way they would in plain Node or on a server. Bun runs test files in one process and caches this module, so every
// DOM test file calls `beforeAll(setupDom)` and `afterAll(cleanupDom)` itself.
export function setupDom(): void {
  if (!GlobalRegistrator.isRegistered) GlobalRegistrator.register();
}

export function cleanupDom(): void {
  if (GlobalRegistrator.isRegistered) void GlobalRegistrator.unregister();
}
