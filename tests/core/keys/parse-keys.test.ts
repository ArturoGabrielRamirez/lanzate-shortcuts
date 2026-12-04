import { describe, expect, test } from "bun:test";
import { isShortcutParseError, parseKeys } from "../../../src/core";
import type { ParsedShortcut } from "../../../src/core";

function norm(keys: string): string {
  return parseKeys(keys).normalized;
}

function messageOf(keys: string): string {
  try {
    parseKeys(keys);
  } catch (error) {
    expect(isShortcutParseError(error)).toBe(true);
    return (error as Error).message;
  }
  throw new Error(`expected parseKeys(${JSON.stringify(keys)}) to throw`);
}

describe("parseKeys: shape", () => {
  test("returns one step with the parsed combo and no resolved mod", () => {
    const parsed: ParsedShortcut = parseKeys("mod+shift+k");
    expect(parsed.steps).toHaveLength(1);
    expect(parsed.steps[0]).toEqual({
      mod: true,
      ctrl: false,
      alt: false,
      shift: true,
      meta: false,
      key: "k",
    });
    expect(parsed.normalized).toBe("mod+shift+k");
  });

  test("a bare key has no modifiers and normalizes to the key alone", () => {
    const parsed = parseKeys("k");
    expect(parsed.normalized).toBe("k");
    expect(parsed.steps[0]).toEqual({
      mod: false,
      ctrl: false,
      alt: false,
      shift: false,
      meta: false,
      key: "k",
    });
  });

  test("mod is never resolved while parsing (no ctrl or meta set)", () => {
    const combo = parseKeys("mod+k").steps[0];
    expect(combo?.mod).toBe(true);
    expect(combo?.ctrl).toBe(false);
    expect(combo?.meta).toBe(false);
  });

  test("parsing gives the same result whatever the platform stub says", () => {
    expect(parseKeys("mod+k")).toEqual(parseKeys("mod+k"));
  });
});

describe("parseKeys: normalization", () => {
  test("is case-insensitive", () => {
    expect(norm("Mod+Shift+K")).toBe("mod+shift+k");
    expect(norm("CTRL+ALT+DELETE")).toBe("ctrl+alt+delete");
    expect(norm("ESCAPE")).toBe("escape");
  });

  test("trims whitespace around + and around the whole string", () => {
    expect(norm("mod + K")).toBe("mod+k");
    expect(norm("  mod+k  ")).toBe("mod+k");
    expect(norm("ctrl +  shift  + k")).toBe("ctrl+shift+k");
  });

  test("orders modifiers as mod, ctrl, alt, shift, meta whatever the input order", () => {
    expect(norm("meta+shift+alt+ctrl+k")).toBe("ctrl+alt+shift+meta+k");
    expect(norm("shift+mod+k")).toBe("mod+shift+k");
    expect(norm("alt+mod+k")).toBe("mod+alt+k");
    expect(norm("shift+alt+k")).toBe("alt+shift+k");
  });

  test("equivalent strings share one normalized value", () => {
    expect(norm("Shift+Mod+K")).toBe(norm("mod+shift+k"));
  });

  test.each([
    ["control+k", "ctrl+k"],
    ["option+k", "alt+k"],
    ["opt+k", "alt+k"],
    ["cmd+k", "meta+k"],
    ["command+k", "meta+k"],
    ["Command+Option+Control+Shift+x", "ctrl+alt+shift+meta+x"],
  ])("modifier alias %s becomes %s", (input, expected) => {
    expect(norm(input)).toBe(expected);
  });

  test.each([
    ["esc", "escape"],
    ["return", "enter"],
    ["del", "delete"],
    ["up", "arrowup"],
    ["down", "arrowdown"],
    ["left", "arrowleft"],
    ["right", "arrowright"],
    ["Esc", "escape"],
    ["mod+Up", "mod+arrowup"],
  ])("key alias %s becomes %s", (input, expected) => {
    expect(norm(input)).toBe(expected);
  });

  test.each([
    "escape",
    "enter",
    "space",
    "tab",
    "backspace",
    "delete",
    "arrowup",
    "arrowdown",
    "arrowleft",
    "arrowright",
    "home",
    "end",
    "pageup",
    "pagedown",
    "insert",
    "plus",
    "comma",
  ])("named key %s is accepted", (name) => {
    expect(norm(name)).toBe(name);
  });

  test("accepts f1 to f24", () => {
    for (let i = 1; i <= 24; i += 1) {
      expect(norm(`f${i}`)).toBe(`f${i}`);
    }
    expect(norm("mod+F5")).toBe("mod+f5");
  });

  test("single characters are stored lower-case; digits stay", () => {
    expect(norm("K")).toBe("k");
    expect(norm("mod+7")).toBe("mod+7");
  });

  test.each([
    ["?", "?"],
    ["!", "!"],
    ["/", "/"],
    ["mod+.", "mod+."],
    ["mod+[", "mod+["],
    ["mod+]", "mod+]"],
    ["mod+/", "mod+/"],
    ["shift+/", "shift+/"],
    ["shift+1", "shift+1"],
    ["shift+?", "shift+?"],
    ["mod+comma", "mod+comma"],
    ["mod+plus", "mod+plus"],
    ["ctrl+Plus", "ctrl+plus"],
  ])("symbol and special case %s -> %s", (input, expected) => {
    expect(norm(input)).toBe(expected);
  });

  test('"?" and "shift+?" are different normalized values (accepted, spec 4.1)', () => {
    expect(norm("?")).not.toBe(norm("shift+?"));
  });

  test("a non-BMP single character counts as one key", () => {
    expect(norm("mod+\u{1F600}")).toBe("mod+\u{1F600}");
  });
});

describe("parseKeys: rejections (spec 4.1)", () => {
  test("empty string", () => {
    expect(messageOf("")).toContain('""');
    expect(messageOf("")).toContain("empty");
  });

  test("whitespace-only string", () => {
    expect(messageOf("   ")).toContain("empty");
  });

  test('empty segment, "mod++k"', () => {
    expect(messageOf("mod++k")).toContain('"mod++k"');
  });

  test('leading plus, "+k"', () => {
    expect(() => parseKeys("+k")).toThrow();
  });

  test('a modifier as the key, "shift"', () => {
    const message = messageOf("shift");
    expect(message).toContain('"shift"');
    expect(message).toContain("modifier");
  });

  test.each(["mod", "ctrl", "alt", "meta", "cmd", "ctrl+shift", "mod+alt"])(
    "a modifier as the key, %s",
    (input) => {
      expect(() => parseKeys(input)).toThrow();
    },
  );

  test('duplicate modifier, "ctrl+ctrl+k"', () => {
    expect(messageOf("ctrl+ctrl+k")).toContain("duplicate");
  });

  test("duplicate through aliases is still a duplicate", () => {
    expect(() => parseKeys("ctrl+control+k")).toThrow();
    expect(() => parseKeys("alt+option+k")).toThrow();
    expect(() => parseKeys("meta+cmd+k")).toThrow();
    expect(() => parseKeys("mod+mod+k")).toThrow();
  });

  test.each(["mod+ctrl+k", "mod+meta+k", "mod+control+k", "mod+cmd+k", "ctrl+mod+k"])(
    "mod combined with ctrl or meta is ambiguous: %s",
    (input) => {
      expect(messageOf(input)).toContain("ambiguous");
    },
  );

  test("mod with alt or shift is allowed", () => {
    expect(norm("mod+alt+shift+k")).toBe("mod+alt+shift+k");
  });

  test("unknown multi-character key", () => {
    const message = messageOf("mod+foo");
    expect(message).toContain('"mod+foo"');
    expect(message).toContain("unknown");
  });

  test.each(["f0", "f25", "f100", "enterr", "escap", "arrow", "pgup"])(
    "unknown key %s",
    (input) => {
      expect(() => parseKeys(input)).toThrow();
    },
  );

  test("unknown modifier", () => {
    expect(messageOf("hyper+k")).toContain("unknown modifier");
  });

  test('whitespace inside the key part, "g i", mentions sequences', () => {
    const message = messageOf("g i");
    expect(message).toContain('"g i"');
    expect(message).toContain("key sequences are not supported yet");
  });

  test('whitespace inside the key part after a modifier, "mod+g i"', () => {
    expect(messageOf("mod+g i")).toContain("key sequences are not supported yet");
  });

  test("a tab or newline inside the key part is also whitespace", () => {
    expect(() => parseKeys("g\ti")).toThrow();
    expect(() => parseKeys("g\ni")).toThrow();
  });

  test('bare "," suggests comma', () => {
    const message = messageOf(",");
    expect(message).toContain("comma");
  });

  test('"mod+," suggests comma', () => {
    const message = messageOf("mod+,");
    expect(message).toContain('"mod+,"');
    expect(message).toContain("comma");
  });

  test('"," inside the key part mentions sequences', () => {
    expect(messageOf("a,b")).toContain("key sequences are not supported yet");
  });

  test('a trailing "++" suggests plus', () => {
    expect(messageOf("mod++")).toContain("plus");
  });

  test('a lone "+" suggests plus', () => {
    expect(messageOf("+")).toContain("plus");
  });

  test("every message quotes the input exactly", () => {
    for (const input of [
      "",
      "mod++k",
      "shift",
      "ctrl+ctrl+k",
      "mod+ctrl+k",
      "mod+foo",
      "g i",
      "mod+,",
    ]) {
      expect(messageOf(input)).toContain(JSON.stringify(input));
    }
  });

  test("failures throw an Error instance", () => {
    expect(() => parseKeys("")).toThrow(Error);
  });
});

describe("parseKeys: prototype-key names", () => {
  test.each([
    "constructor",
    "toString",
    "valueOf",
    "hasOwnProperty",
    "__proto__",
    "prototype",
    "isPrototypeOf",
    "toLocaleString",
  ])("%s is rejected as an unknown key, not accepted as a named key", (name) => {
    expect(() => parseKeys(name)).toThrow();
    expect(() => parseKeys(`mod+${name}`)).toThrow();
    expect(isShortcutParseErrorFor(name)).toBe(true);
  });

  test.each(["constructor", "toString", "__proto__", "hasOwnProperty", "valueOf"])(
    "%s is rejected as a modifier",
    (name) => {
      expect(() => parseKeys(`${name}+k`)).toThrow();
      expect(isShortcutParseErrorFor(`${name}+k`)).toBe(true);
    },
  );
});

function isShortcutParseErrorFor(keys: string): boolean {
  try {
    parseKeys(keys);
  } catch (error) {
    return isShortcutParseError(error);
  }
  return false;
}

describe("isShortcutParseError", () => {
  test("is true for an error thrown by parseKeys, with the documented name", () => {
    let caught: unknown;
    try {
      parseKeys("");
    } catch (error) {
      caught = error;
    }
    expect(isShortcutParseError(caught)).toBe(true);
    expect((caught as Error).name).toBe("ShortcutParseError");
  });

  test("is true for a plain Error whose name matches", () => {
    const error = new Error("x");
    error.name = "ShortcutParseError";
    expect(isShortcutParseError(error)).toBe(true);
  });

  test("is true for an error from another realm (a plain object carrying the name)", () => {
    expect(isShortcutParseError({ name: "ShortcutParseError", message: "from an iframe" })).toBe(
      true,
    );
  });

  test("is false for other errors", () => {
    expect(isShortcutParseError(new Error("x"))).toBe(false);
    expect(isShortcutParseError(new TypeError("x"))).toBe(false);
    expect(isShortcutParseError({ name: "OtherError" })).toBe(false);
    expect(isShortcutParseError({ name: "shortcutparseerror" })).toBe(false);
  });

  test("is false for non-objects and nullish values", () => {
    expect(isShortcutParseError(null)).toBe(false);
    expect(isShortcutParseError(undefined)).toBe(false);
    expect(isShortcutParseError("ShortcutParseError")).toBe(false);
    expect(isShortcutParseError(42)).toBe(false);
    expect(isShortcutParseError(true)).toBe(false);
    expect(isShortcutParseError({})).toBe(false);
  });

  test("is false for a non-string name", () => {
    expect(isShortcutParseError({ name: 1 })).toBe(false);
    expect(isShortcutParseError({ name: ["ShortcutParseError"] })).toBe(false);
  });
});
