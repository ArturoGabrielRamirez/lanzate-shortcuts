import { getKeyAriaName, getKeyDisplay } from "./key-names";
import { parseKeys } from "./parse-keys";
import type { KeyCombo, ParsedShortcut } from "./parse-keys";
import { detectPlatform } from "./platform";
import type { Platform } from "./platform";

export interface FormatOptions {
  platform?: Platform | undefined; // default: detectPlatform()
}

interface ResolvedModifiers {
  readonly ctrl: boolean;
  readonly alt: boolean;
  readonly shift: boolean;
  readonly meta: boolean;
}

function toParsed(keys: string | ParsedShortcut): ParsedShortcut {
  return typeof keys === "string" ? parseKeys(keys) : keys;
}

/** `mod` resolves to meta on "mac" and ctrl on "other", at use time. */
function resolveModifiers(combo: KeyCombo, platform: Platform): ResolvedModifiers {
  const mac = platform === "mac";
  return {
    ctrl: combo.ctrl || (combo.mod && !mac),
    alt: combo.alt,
    shift: combo.shift,
    meta: combo.meta || (combo.mod && mac),
  };
}

/** Display tokens in platform order. Mac: ⌃ ⌥ ⇧ ⌘ then the key. Others: Ctrl Alt Shift Meta then the key. */
export function getKeyParts(keys: string | ParsedShortcut, options?: FormatOptions): readonly string[] {
  const combo = toParsed(keys).steps[0];
  if (combo === undefined) return [];
  const platform = options?.platform ?? detectPlatform();
  const resolved = resolveModifiers(combo, platform);
  const mac = platform === "mac";
  const parts: string[] = [];
  if (resolved.ctrl) parts.push(mac ? "⌃" : "Ctrl");
  if (resolved.alt) parts.push(mac ? "⌥" : "Alt");
  if (resolved.shift) parts.push(mac ? "⇧" : "Shift");
  if (resolved.meta) parts.push(mac ? "⌘" : "Meta");
  parts.push(getKeyDisplay(combo.key));
  return parts;
}

/** Joins the parts: Mac with no separator (`⌘K`), others with `+` (`Ctrl+K`). */
export function formatShortcut(keys: string | ParsedShortcut, options?: FormatOptions): string {
  const platform = options?.platform ?? detectPlatform();
  return getKeyParts(keys, { platform }).join(platform === "mac" ? "" : "+");
}

/** `aria-keyshortcuts` value with resolved names, in the order Control, Alt, Shift, Meta, key (`Meta+K`). */
export function getAriaKeyShortcuts(keys: string | ParsedShortcut, options?: FormatOptions): string {
  const combo = toParsed(keys).steps[0];
  if (combo === undefined) return "";
  const platform = options?.platform ?? detectPlatform();
  const resolved = resolveModifiers(combo, platform);
  const parts: string[] = [];
  if (resolved.ctrl) parts.push("Control");
  if (resolved.alt) parts.push("Alt");
  if (resolved.shift) parts.push("Shift");
  if (resolved.meta) parts.push("Meta");
  parts.push(getKeyAriaName(combo.key));
  return parts.join("+");
}
