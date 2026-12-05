import { createHintModeStore } from "../hint-mode/hint-mode-store";
import { detectPlatform } from "../keys/platform";
import { parseKeys } from "../keys/parse-keys";
import type { Platform } from "../keys/types/platform";
import type { ShortcutKeyEvent } from "../keys/types/shortcut-key-event";
import { computeActiveShortcuts } from "./active-shortcuts";
import { reportConflicts } from "./conflicts";
import { DEFAULT_EXCLUSIVE } from "./constants/scope-defaults";
import { dispatchEvent } from "./dispatch";
import { applyPatch, createEntry } from "./entries";
import { createListenerHooks } from "./listener-hooks";
import { assertScopeId } from "./scope-id";
import { createScopeStack } from "./scope-stack";
import type { PushScopeOptions } from "./types/push-scope-options";
import type { RegisteredShortcut } from "./types/registered-shortcut";
import type { RegistryHooks } from "./types/registry-hooks";
import type { ShortcutEntry } from "./types/shortcut-entry";
import type { ShortcutHandle } from "./types/shortcut-handle";
import type { ShortcutHandler } from "./types/shortcut-handler";
import type { ShortcutOptions } from "./types/shortcut-options";
import type { ShortcutPatch } from "./types/shortcut-patch";
import type { ShortcutRegistry } from "./types/shortcut-registry";
import type { ShortcutRegistryOptions } from "./types/shortcut-registry-options";
import { createVersionedCache } from "./versioned-cache";
import { createWarner } from "./warnings";

function assertHandler(handler: unknown): asserts handler is ShortcutHandler {
  if (typeof handler !== "function") {
    throw new TypeError("[lanzate-shortcuts] The shortcut handler must be a function.");
  }
}

/**
 * Registry with the internal listener hooks (used by the shared document listener). `createShortcutRegistry` is the
 * public form without hooks. Single writer of the entries and the scope stack.
 */
export function createRegistryWithHooks(
  options: ShortcutRegistryOptions = {},
  hooks: RegistryHooks = {},
): ShortcutRegistry {
  const warner = createWarner(options);
  const hintMode = createHintModeStore(options.hintMode);
  const stack = createScopeStack();
  const records = new Map<number, RegisteredShortcut>();
  // Same behavior as the hint mode store: a Set, notified through a copy.
  const listeners = new Set<() => void>();
  let platform: Platform | undefined = options.platform;
  let nextId = 1;
  let version = 0;

  const getPlatform = (): Platform => (platform ??= detectPlatform());
  const listEntries = (): ShortcutEntry[] => [...records.values()].map((record) => record.entry);
  const scopesCache = createVersionedCache(() => Object.freeze([...stack.getReachable()]));
  const allCache = createVersionedCache(() => Object.freeze(listEntries()));
  const activeCache = createVersionedCache(() =>
    computeActiveShortcuts(listEntries(), stack.getReachable(), getPlatform()),
  );

  function notify(): void {
    for (const listener of [...listeners]) listener();
  }

  function changed(): void {
    version += 1;
    notify();
  }

  function unregister(id: number): void {
    if (!records.delete(id)) return;
    version += 1;
    if (records.size === 0) hooks.onEmpty?.();
    notify();
  }

  function update(id: number, patch: ShortcutPatch): void {
    const record = records.get(id);
    if (record === undefined) return;
    if (patch.handler !== undefined) assertHandler(patch.handler);
    const entry = applyPatch(record.entry, patch);
    const handler = patch.handler ?? record.handler;
    if (entry === record.entry) {
      // A new handler alone is not visible in any snapshot: swap it without notifying.
      if (handler !== record.handler) records.set(id, { entry, handler });
      return;
    }
    records.set(id, { entry, handler });
    version += 1;
    reportConflicts(entry, listEntries(), getPlatform(), warner);
    notify();
  }

  function register(
    keys: string,
    handler: ShortcutHandler,
    shortcutOptions: ShortcutOptions = {},
  ): ShortcutHandle {
    assertHandler(handler);
    const entry = createEntry(nextId, keys, parseKeys(keys), shortcutOptions);
    nextId += 1;
    const wasEmpty = records.size === 0;
    records.set(entry.id, { entry, handler });
    version += 1;
    if (wasEmpty) hooks.onFirstRegister?.(dispatch);
    reportConflicts(entry, listEntries(), getPlatform(), warner);
    notify();
    return {
      id: entry.id,
      unregister: () => unregister(entry.id),
      update: (patch) => update(entry.id, patch),
    };
  }

  function pushScope(scope: string, scopeOptions: PushScopeOptions = {}): () => void {
    assertScopeId(scope);
    const pop = stack.push(scope, scopeOptions.exclusive ?? DEFAULT_EXCLUSIVE);
    changed();
    return () => {
      if (pop()) changed();
    };
  }

  function dispatch(event: ShortcutKeyEvent): boolean {
    return dispatchEvent(event, {
      scopes: scopesCache.get(version),
      records: [...records.values()],
      platform: getPlatform(),
      onInvalidSelector: (selector) =>
        warner.warnOnce(`invalid-selector|${selector}`, {
          code: "invalid-selector",
          message: `The ignoreWhenFocusWithin selector ${JSON.stringify(selector)} is not valid and was ignored.`,
        }),
    });
  }

  function dispose(): void {
    const hadEntries = records.size > 0;
    records.clear();
    stack.clear();
    listeners.clear();
    version += 1;
    if (hadEntries) hooks.onEmpty?.();
  }

  return {
    register,
    pushScope,
    getActiveScopes: () => scopesCache.get(version),
    getShortcuts: () => allCache.get(version),
    getActiveShortcuts: () => activeCache.get(version),
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispatch,
    getLabel: (entry) =>
      entry.label === undefined
        ? undefined
        : (options.resolveLabel?.(entry.label, entry) ?? entry.label),
    getPlatform,
    hintMode,
    dispose,
  };
}

/** Creates an isolated registry: its own entries, scope stack, hint mode store and warnings. */
export function createShortcutRegistry(options: ShortcutRegistryOptions = {}): ShortcutRegistry {
  return createRegistryWithHooks(options, createListenerHooks());
}
