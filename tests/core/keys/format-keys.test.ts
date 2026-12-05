import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  detectPlatform,
  formatShortcut,
  getAriaKeyShortcuts,
  getKeyParts,
  parseKeys,
} from "../../../src/core";

type Descriptor = PropertyDescriptor | undefined;

let savedNavigator: Descriptor;

function stubNavigator(value: unknown): void {
  Object.defineProperty(globalThis, "navigator", { value, configurable: true, writable: true });
}

beforeEach(() => {
  savedNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
});

afterEach(() => {
  if (savedNavigator === undefined) {
    Reflect.deleteProperty(globalThis, "navigator");
  } else {
    Object.defineProperty(globalThis, "navigator", savedNavigator);
  }
});

const MAC = { platform: "mac" } as const;
const OTHER = { platform: "other" } as const;

describe("detectPlatform", () => {
  test('returns "other" when there is no navigator (SSR)', () => {
    stubNavigator(undefined);
    expect(typeof navigator).toBe("undefined");
    expect(detectPlatform()).toBe("other");
  });

  test('returns "other" when navigator is deleted from globalThis', () => {
    Reflect.deleteProperty(globalThis, "navigator");
    expect(detectPlatform()).toBe("other");
  });

  test("reads userAgentData.platform first", () => {
    stubNavigator({
      userAgentData: { platform: "macOS" },
      platform: "Win32",
      userAgent: "Windows",
    });
    expect(detectPlatform()).toBe("mac");
  });

  test("userAgentData.platform wins even when it says a non-Mac platform", () => {
    stubNavigator({
      userAgentData: { platform: "Windows" },
      platform: "MacIntel",
      userAgent: "Macintosh",
    });
    expect(detectPlatform()).toBe("other");
  });

  test("an empty userAgentData.platform falls back to navigator.platform", () => {
    stubNavigator({ userAgentData: { platform: "" }, platform: "MacIntel", userAgent: "Windows" });
    expect(detectPlatform()).toBe("mac");
  });

  test("a missing userAgentData falls back to navigator.platform", () => {
    stubNavigator({ platform: "MacIntel", userAgent: "x" });
    expect(detectPlatform()).toBe("mac");
  });

  test("an empty navigator.platform falls back to userAgent", () => {
    stubNavigator({
      userAgentData: { platform: "" },
      platform: "",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X)",
    });
    expect(detectPlatform()).toBe("mac");
  });

  test.each([
    ["MacIntel", "mac"],
    ["MacPPC", "mac"],
    ["iPhone", "mac"],
    ["iPad", "mac"],
    ["iPod", "mac"],
    ["macOS", "mac"],
    ["Win32", "other"],
    ["Linux x86_64", "other"],
    ["Android", "other"],
  ] as const)("navigator.platform %s -> %s", (value, expected) => {
    stubNavigator({ platform: value });
    expect(detectPlatform()).toBe(expected);
  });

  test('returns "other" when every source is empty or missing', () => {
    stubNavigator({});
    expect(detectPlatform()).toBe("other");
    stubNavigator({ userAgentData: {}, platform: "", userAgent: "" });
    expect(detectPlatform()).toBe("other");
  });

  test("restores navigator after each test (guard for the stubbing helper)", () => {
    stubNavigator({ platform: "MacIntel" });
    expect(detectPlatform()).toBe("mac");
  });
});

describe("getKeyParts: mac", () => {
  test("uses symbols in the order control, option, shift, command, key", () => {
    expect(getKeyParts("ctrl+alt+shift+meta+k", MAC)).toEqual(["⌃", "⌥", "⇧", "⌘", "K"]);
  });

  test("mod resolves to command", () => {
    expect(getKeyParts("mod+k", MAC)).toEqual(["⌘", "K"]);
  });

  test("platform order differs from normalized order (shift before command)", () => {
    expect(getKeyParts("mod+shift+k", MAC)).toEqual(["⇧", "⌘", "K"]);
  });

  test("aliases show the same as the canonical modifier", () => {
    expect(getKeyParts("cmd+opt+k", MAC)).toEqual(["⌥", "⌘", "K"]);
  });
});

describe("getKeyParts: other", () => {
  test("uses words in the order Ctrl, Alt, Shift, Meta, key", () => {
    expect(getKeyParts("meta+shift+alt+ctrl+k", OTHER)).toEqual([
      "Ctrl",
      "Alt",
      "Shift",
      "Meta",
      "K",
    ]);
  });

  test("mod resolves to Ctrl", () => {
    expect(getKeyParts("mod+k", OTHER)).toEqual(["Ctrl", "K"]);
  });

  test("an explicit meta shows as Meta", () => {
    expect(getKeyParts("cmd+k", OTHER)).toEqual(["Meta", "K"]);
  });
});

describe("getKeyParts: key labels", () => {
  test.each([
    ["escape", "Esc"],
    ["esc", "Esc"],
    ["enter", "Enter"],
    ["space", "Space"],
    ["tab", "Tab"],
    ["backspace", "Backspace"],
    ["delete", "Del"],
    ["del", "Del"],
    ["arrowup", "↑"],
    ["down", "↓"],
    ["left", "←"],
    ["right", "→"],
    ["home", "Home"],
    ["end", "End"],
    ["pageup", "PageUp"],
    ["pagedown", "PageDown"],
    ["insert", "Insert"],
    ["f5", "F5"],
    ["f24", "F24"],
    ["plus", "+"],
    ["comma", ","],
    ["k", "K"],
    ["7", "7"],
    ["?", "?"],
    ["/", "/"],
    ["[", "["],
  ])("key %s is shown as %s", (input, label) => {
    expect(getKeyParts(input, OTHER)).toEqual([label]);
    expect(getKeyParts(input, MAC)).toEqual([label]);
  });
});

describe("formatShortcut", () => {
  test("mac joins with no separator", () => {
    expect(formatShortcut("mod+k", MAC)).toBe("⌘K");
    expect(formatShortcut("mod+shift+k", MAC)).toBe("⇧⌘K");
    expect(formatShortcut("ctrl+alt+shift+meta+k", MAC)).toBe("⌃⌥⇧⌘K");
  });

  test("other joins with +", () => {
    expect(formatShortcut("mod+k", OTHER)).toBe("Ctrl+K");
    expect(formatShortcut("mod+shift+k", OTHER)).toBe("Ctrl+Shift+K");
    expect(formatShortcut("escape", OTHER)).toBe("Esc");
  });

  test("keys with a symbol display", () => {
    expect(formatShortcut("mod+comma", MAC)).toBe("⌘,");
    expect(formatShortcut("mod+comma", OTHER)).toBe("Ctrl+,");
    expect(formatShortcut("mod+arrowup", OTHER)).toBe("Ctrl+↑");
    expect(formatShortcut("?", MAC)).toBe("?");
  });

  test("the plus key shows as +", () => {
    expect(formatShortcut("mod+plus", OTHER)).toBe("Ctrl++");
    expect(formatShortcut("mod+plus", MAC)).toBe("⌘+");
  });

  test("accepts a ParsedShortcut and gives the same result as the string", () => {
    const parsed = parseKeys("mod+shift+k");
    expect(formatShortcut(parsed, MAC)).toBe(formatShortcut("mod+shift+k", MAC));
    expect(getKeyParts(parsed, OTHER)).toEqual(getKeyParts("mod+shift+k", OTHER));
    expect(getAriaKeyShortcuts(parsed, OTHER)).toBe(getAriaKeyShortcuts("mod+shift+k", OTHER));
  });

  test("the same parsed shortcut resolves mod differently per platform (mod stays unresolved)", () => {
    const parsed = parseKeys("mod+k");
    expect(formatShortcut(parsed, MAC)).toBe("⌘K");
    expect(formatShortcut(parsed, OTHER)).toBe("Ctrl+K");
    expect(parsed.steps[0]?.mod).toBe(true);
    expect(parsed.steps[0]?.meta).toBe(false);
    expect(parsed.steps[0]?.ctrl).toBe(false);
  });

  test("does not mutate the parsed shortcut", () => {
    const parsed = parseKeys("mod+k");
    const before = JSON.stringify(parsed);
    formatShortcut(parsed, MAC);
    getAriaKeyShortcuts(parsed, OTHER);
    expect(JSON.stringify(parsed)).toBe(before);
  });

  test("an invalid string throws a ShortcutParseError", () => {
    expect(() => formatShortcut("mod+,", MAC)).toThrow(/comma/);
  });

  test("an empty steps array gives no parts and empty strings", () => {
    const empty = { steps: [], normalized: "" };
    expect(getKeyParts(empty, OTHER)).toEqual([]);
    expect(formatShortcut(empty, OTHER)).toBe("");
    expect(getAriaKeyShortcuts(empty, OTHER)).toBe("");
  });
});

describe("default platform comes from detectPlatform", () => {
  test("mac navigator -> mac display", () => {
    stubNavigator({ platform: "MacIntel" });
    expect(formatShortcut("mod+k")).toBe("⌘K");
    expect(getKeyParts("mod+k")).toEqual(["⌘", "K"]);
    expect(getAriaKeyShortcuts("mod+k")).toBe("Meta+K");
  });

  test("windows navigator -> other display", () => {
    stubNavigator({ platform: "Win32" });
    expect(formatShortcut("mod+k")).toBe("Ctrl+K");
    expect(getAriaKeyShortcuts("mod+k")).toBe("Control+K");
  });

  test("no navigator -> other display", () => {
    stubNavigator(undefined);
    expect(formatShortcut("mod+k")).toBe("Ctrl+K");
  });

  test("platform: undefined means the default (exactOptionalPropertyTypes friendly)", () => {
    stubNavigator({ platform: "MacIntel" });
    expect(formatShortcut("mod+k", { platform: undefined })).toBe("⌘K");
    expect(getKeyParts("mod+k", { platform: undefined })).toEqual(["⌘", "K"]);
    expect(getAriaKeyShortcuts("mod+k", { platform: undefined })).toBe("Meta+K");
  });

  test("an explicit platform wins over the detected one", () => {
    stubNavigator({ platform: "MacIntel" });
    expect(formatShortcut("mod+k", OTHER)).toBe("Ctrl+K");
  });

  test("an empty options object uses the detected platform", () => {
    stubNavigator({ platform: "MacIntel" });
    expect(formatShortcut("mod+k", {})).toBe("⌘K");
  });
});

describe("getAriaKeyShortcuts", () => {
  test("mod resolves to Meta on mac and Control elsewhere", () => {
    expect(getAriaKeyShortcuts("mod+k", MAC)).toBe("Meta+K");
    expect(getAriaKeyShortcuts("mod+k", OTHER)).toBe("Control+K");
  });

  test("orders Control, Alt, Shift, Meta, key", () => {
    expect(getAriaKeyShortcuts("meta+shift+alt+ctrl+k", OTHER)).toBe("Control+Alt+Shift+Meta+K");
    expect(getAriaKeyShortcuts("mod+shift+k", OTHER)).toBe("Control+Shift+K");
    expect(getAriaKeyShortcuts("mod+shift+k", MAC)).toBe("Shift+Meta+K");
  });

  test("single letters are upper-case", () => {
    expect(getAriaKeyShortcuts("k", OTHER)).toBe("K");
  });

  test.each([
    ["escape", "Escape"],
    ["esc", "Escape"],
    ["enter", "Enter"],
    ["space", "Space"],
    ["tab", "Tab"],
    ["backspace", "Backspace"],
    ["delete", "Delete"],
    ["arrowup", "ArrowUp"],
    ["down", "ArrowDown"],
    ["left", "ArrowLeft"],
    ["right", "ArrowRight"],
    ["home", "Home"],
    ["end", "End"],
    ["pageup", "PageUp"],
    ["pagedown", "PageDown"],
    ["insert", "Insert"],
    ["f5", "F5"],
    ["7", "7"],
    ["/", "/"],
    ["?", "?"],
  ])("key %s has ARIA name %s", (input, name) => {
    expect(getAriaKeyShortcuts(input, OTHER)).toBe(name);
  });

  test("comma is written as the character, as in Meta+,", () => {
    expect(getAriaKeyShortcuts("mod+comma", MAC)).toBe("Meta+,");
    expect(getAriaKeyShortcuts("mod+comma", OTHER)).toBe("Control+,");
  });

  test("the plus key is named Plus (the + is the separator), while its display stays +", () => {
    expect(getAriaKeyShortcuts("plus", OTHER)).toBe("Plus");
    expect(getAriaKeyShortcuts("mod+plus", OTHER)).toBe("Control+Plus");
    expect(getAriaKeyShortcuts("mod+plus", MAC)).toBe("Meta+Plus");
    expect(getKeyParts("mod+plus", OTHER)).toEqual(["Ctrl", "+"]);
  });

  test("the result has no ambiguous trailing + for plus", () => {
    expect(getAriaKeyShortcuts("ctrl+plus", OTHER).endsWith("++")).toBe(false);
  });
});

describe("SSR safety", () => {
  test("every formatter works with navigator absent and an explicit platform", () => {
    stubNavigator(undefined);
    expect(formatShortcut("mod+k", MAC)).toBe("⌘K");
    expect(getKeyParts("mod+k", OTHER)).toEqual(["Ctrl", "K"]);
    expect(getAriaKeyShortcuts("mod+k", MAC)).toBe("Meta+K");
  });

  test("no window or document is needed", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");
    expect(formatShortcut("mod+k", OTHER)).toBe("Ctrl+K");
  });
});
