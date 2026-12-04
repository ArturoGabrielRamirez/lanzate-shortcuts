import { GlobalRegistrator } from "@happy-dom/global-registrator";

// Opt-in DOM: `import { cleanupDom } from "./dom"` as the first import of a test that needs document, window or
// KeyboardEvent, and call `afterAll(cleanupDom)`. Core tests do not import this, so they run the way they would in
// plain Node or on a server. Bun runs test files in one process, so the DOM must be removed when the file is done.
if (!GlobalRegistrator.isRegistered) GlobalRegistrator.register();

export function cleanupDom(): void {
  if (GlobalRegistrator.isRegistered) void GlobalRegistrator.unregister();
}
