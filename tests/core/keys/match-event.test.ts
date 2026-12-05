import { describe, expect, test } from "bun:test";
import { parseKeys } from "../../../src/core";
import { matchesEvent } from "../../../src/core/keys/match-event";
import { assertMatchableByCode } from "../../../src/core/keys/assert-matchable-by-code";
import { isShortcutParseError } from "../../../src/core";
import type { Platform } from "../../../src/core";
import type { MatchBy } from "../../../src/core/keys/types/match-by";
import { createKeyEvent } from "../../helpers/key-event";
import type { KeyEventInit } from "../../helpers/types/key-event-init";

function matches(
  keys: string,
  init: KeyEventInit,
  options: { platform?: Platform; matchBy?: MatchBy } = {},
): boolean {
  return matchesEvent(parseKeys(keys), createKeyEvent(init), {
    platform: options.platform ?? "other",
    matchBy: options.matchBy ?? "key",
  });
}

describe("shifted symbols", () => {
  test('"?" matches on US (key "?", shift held)', () => {
    expect(matches("?", { key: "?", code: "Slash", shiftKey: true })).toBe(true);
  });
  test('"?" matches on AZERTY', () => {
    expect(matches("?", { key: "?", code: "Comma", shiftKey: true })).toBe(true);
  });
  test('"?" matches on QWERTZ', () => {
    expect(matches("?", { key: "?", code: "Minus", shiftKey: true })).toBe(true);
  });
  test('"?" also matches where no Shift is needed', () => {
    expect(matches("?", { key: "?", code: "Slash", shiftKey: false })).toBe(true);
  });
  test('"!" matches on US (shift held)', () => {
    expect(matches("!", { key: "!", code: "Digit1", shiftKey: true })).toBe(true);
  });
  test('"!" matches on AZERTY without Shift', () => {
    expect(matches("!", { key: "!", code: "Slash", shiftKey: false })).toBe(true);
  });
  test('"shift+?" matches with Shift and not without', () => {
    expect(matches("shift+?", { key: "?", shiftKey: true })).toBe(true);
    expect(matches("shift+?", { key: "?", shiftKey: false })).toBe(false);
  });
  test('"shift+/" does not match on US, where key is "?"', () => {
    expect(matches("shift+/", { key: "?", code: "Slash", shiftKey: true })).toBe(false);
  });
  test('"shift+/" matches on a layout where "/" needs Shift', () => {
    expect(matches("shift+/", { key: "/", code: "Digit7", shiftKey: true })).toBe(true);
  });
  test('"/" does not match when key is "?"', () => {
    expect(matches("/", { key: "?", code: "Slash", shiftKey: true })).toBe(false);
  });
  test('"shift+1" matches on AZERTY (key "1" with Shift)', () => {
    expect(matches("shift+1", { key: "1", code: "Digit1", shiftKey: true })).toBe(true);
  });
  test('"shift+1" does not match on US, where key is "!"', () => {
    expect(matches("shift+1", { key: "!", code: "Digit1", shiftKey: true })).toBe(false);
  });
  test("the shifted-symbol exception does not apply when the combo requires another modifier", () => {
    expect(matches("ctrl+?", { key: "?", shiftKey: true, ctrlKey: true })).toBe(true);
    expect(matches("ctrl+?", { key: "?", shiftKey: true })).toBe(false);
  });
  test("the shifted-symbol exception does not apply with matchBy code", () => {
    expect(matches("/", { key: "?", code: "Slash", shiftKey: true }, { matchBy: "code" })).toBe(
      false,
    );
    expect(matches("/", { key: "/", code: "Slash" }, { matchBy: "code" })).toBe(true);
  });
});

describe("letters, digits and named keys compare Shift exactly", () => {
  test('"k" does not match Shift+K', () => {
    expect(matches("k", { key: "K", code: "KeyK", shiftKey: true })).toBe(false);
  });
  test('"shift+k" matches Shift+K and not plain k', () => {
    expect(matches("shift+k", { key: "K", code: "KeyK", shiftKey: true })).toBe(true);
    expect(matches("shift+k", { key: "k", code: "KeyK" })).toBe(false);
  });
  test('"1" does not match Shift+1 on a US layout (key "!")', () => {
    expect(matches("1", { key: "!", shiftKey: true })).toBe(false);
  });
  test('"1" does not match when Shift is held and key is "1"', () => {
    expect(matches("1", { key: "1", shiftKey: true })).toBe(false);
  });
  test("named keys compare Shift exactly", () => {
    expect(matches("escape", { key: "Escape", shiftKey: true })).toBe(false);
    expect(matches("shift+escape", { key: "Escape", shiftKey: true })).toBe(true);
    expect(matches("arrowup", { key: "ArrowUp", shiftKey: true })).toBe(false);
  });
  test('"plus" and "comma" are named keys, so Shift is exact', () => {
    expect(matches("plus", { key: "+", shiftKey: true })).toBe(false);
    expect(matches("shift+plus", { key: "+", shiftKey: true })).toBe(true);
    expect(matches("comma", { key: ",", code: "Comma" })).toBe(true);
    expect(matches("comma", { key: ",", shiftKey: true })).toBe(false);
  });
});

describe("Caps Lock", () => {
  test('key "K" without Shift matches "k"', () => {
    expect(matches("k", { key: "K", code: "KeyK", shiftKey: false })).toBe(true);
  });
  test("Shift is read from shiftKey, not from the case", () => {
    expect(matches("shift+k", { key: "K", shiftKey: false })).toBe(false);
  });
  test('Caps Lock plus Shift gives key "k" with shiftKey true and matches "shift+k"', () => {
    expect(matches("shift+k", { key: "k", shiftKey: true })).toBe(true);
  });
});

describe("named keys and function keys", () => {
  test.each([
    ["escape", "Escape"],
    ["esc", "Escape"],
    ["enter", "Enter"],
    ["space", " "],
    ["tab", "Tab"],
    ["arrowup", "ArrowUp"],
    ["down", "ArrowDown"],
    ["f5", "F5"],
    ["f12", "F12"],
  ])('"%s" matches event.key %p', (keys, key) => {
    expect(matches(keys, { key })).toBe(true);
  });
  test("a different named key does not match", () => {
    expect(matches("escape", { key: "Enter" })).toBe(false);
  });
});

describe("modifiers", () => {
  test("extra modifiers on the event prevent a match", () => {
    expect(matches("k", { key: "k", ctrlKey: true })).toBe(false);
    expect(matches("k", { key: "k", altKey: true })).toBe(false);
    expect(matches("k", { key: "k", metaKey: true })).toBe(false);
  });
  test("missing modifiers prevent a match", () => {
    expect(matches("ctrl+alt+k", { key: "k", ctrlKey: true })).toBe(false);
    expect(matches("ctrl+alt+k", { key: "k", ctrlKey: true, altKey: true })).toBe(true);
  });
  test('"mod+k" resolves to Ctrl on other platforms', () => {
    expect(matches("mod+k", { key: "k", ctrlKey: true }, { platform: "other" })).toBe(true);
    expect(matches("mod+k", { key: "k", metaKey: true }, { platform: "other" })).toBe(false);
  });
  test('"mod+k" resolves to Meta on mac', () => {
    expect(matches("mod+k", { key: "k", metaKey: true }, { platform: "mac" })).toBe(true);
    expect(matches("mod+k", { key: "k", ctrlKey: true }, { platform: "mac" })).toBe(false);
  });
  test("explicit meta and ctrl do not depend on the platform", () => {
    expect(matches("meta+k", { key: "k", metaKey: true }, { platform: "other" })).toBe(true);
    expect(matches("ctrl+k", { key: "k", ctrlKey: true }, { platform: "mac" })).toBe(true);
  });
});

describe("AltGraph", () => {
  test("AltGr reported as Ctrl+Alt matches a plain symbol shortcut by event.key", () => {
    expect(matches("@", { key: "@", ctrlKey: true, altKey: true, altGraph: true })).toBe(true);
  });
  test("without AltGraph the same flags do not match", () => {
    expect(matches("@", { key: "@", ctrlKey: true, altKey: true })).toBe(false);
  });
  test("AltGraph ignores ctrl and alt of the combo too, so only the key is trusted", () => {
    expect(matches("ctrl+alt+q", { key: "q", ctrlKey: true, altKey: true, altGraph: true })).toBe(
      false,
    );
  });
  test("an event without getModifierState still works", () => {
    const event = createKeyEvent({ key: "k" }) as unknown as Record<string, unknown>;
    delete event["getModifierState"];
    expect(
      matchesEvent(parseKeys("k"), event as never, { platform: "other", matchBy: "key" }),
    ).toBe(true);
  });
});

describe("IME, dead and unknown keys", () => {
  test("isComposing never matches, for either matchBy", () => {
    expect(matches("k", { key: "k", isComposing: true })).toBe(false);
    expect(matches("k", { key: "k", code: "KeyK", isComposing: true }, { matchBy: "code" })).toBe(
      false,
    );
  });
  test("keyCode 229 never matches, for either matchBy", () => {
    expect(matches("k", { key: "k", keyCode: 229 })).toBe(false);
    expect(matches("k", { key: "k", code: "KeyK", keyCode: 229 }, { matchBy: "code" })).toBe(false);
  });
  test('key "Process" never matches, for either matchBy', () => {
    expect(matches("k", { key: "Process", code: "KeyK" })).toBe(false);
    expect(matches("k", { key: "Process", code: "KeyK" }, { matchBy: "code" })).toBe(false);
  });
  test("other keyCodes are not treated as IME", () => {
    expect(matches("k", { key: "k", keyCode: 75 })).toBe(true);
  });
  test('"Dead" and "Unidentified" never match with matchBy key', () => {
    expect(matches("e", { key: "Dead", code: "KeyE", altKey: true })).toBe(false);
    expect(matches("alt+e", { key: "Dead", code: "KeyE", altKey: true })).toBe(false);
    expect(matches("k", { key: "Unidentified", code: "KeyK" })).toBe(false);
  });
  test('"Dead" and "Unidentified" are allowed with matchBy code (alt+e on macOS)', () => {
    expect(matches("alt+e", { key: "Dead", code: "KeyE", altKey: true }, { matchBy: "code" })).toBe(
      true,
    );
    expect(matches("k", { key: "Unidentified", code: "KeyK" }, { matchBy: "code" })).toBe(true);
  });
  test('"Dead" with matchBy code still needs the right code and modifiers', () => {
    expect(matches("alt+e", { key: "Dead", code: "KeyI", altKey: true }, { matchBy: "code" })).toBe(
      false,
    );
    expect(matches("alt+e", { key: "Dead", code: "KeyE" }, { matchBy: "code" })).toBe(false);
  });
});

describe("malformed events", () => {
  test.each([[undefined], [null], [5], [{}], [["k"]]])(
    "non-string event.key %p returns no match",
    (key) => {
      const event = { ...createKeyEvent({ key: "k" }), key } as never;
      expect(() =>
        matchesEvent(parseKeys("k"), event, { platform: "other", matchBy: "key" }),
      ).not.toThrow();
      expect(matchesEvent(parseKeys("k"), event, { platform: "other", matchBy: "key" })).toBe(
        false,
      );
      expect(matchesEvent(parseKeys("k"), event, { platform: "other", matchBy: "code" })).toBe(
        false,
      );
    },
  );
  test("a parsed shortcut with no steps never matches", () => {
    const empty = { steps: [], normalized: "" };
    expect(
      matchesEvent(empty, createKeyEvent({ key: "k" }), { platform: "other", matchBy: "key" }),
    ).toBe(false);
  });
});

describe("matchBy key never reads event.code", () => {
  test("a throwing code getter is harmless", () => {
    const event = createKeyEvent({ key: "?", shiftKey: true });
    Object.defineProperty(event, "code", {
      get() {
        throw new Error("event.code must not be read when matching by key");
      },
    });
    for (const keys of ["?", "shift+/", "k", "escape", "mod+k", "shift+1"]) {
      expect(() =>
        matchesEvent(parseKeys(keys), event, { platform: "other", matchBy: "key" }),
      ).not.toThrow();
    }
    expect(matchesEvent(parseKeys("?"), event, { platform: "other", matchBy: "key" })).toBe(true);
  });
});

describe("non-QWERTY layouts", () => {
  test("QWERTZ: physical Y key produces key z; matchBy key follows the keycap", () => {
    const ev = { key: "z", code: "KeyY" };
    expect(matches("z", ev)).toBe(true);
    expect(matches("y", ev)).toBe(false);
  });
  test("QWERTZ: matchBy code follows the physical position", () => {
    const ev = { key: "z", code: "KeyY" };
    expect(matches("y", ev, { matchBy: "code" })).toBe(true);
    expect(matches("z", ev, { matchBy: "code" })).toBe(false);
  });
  test("AZERTY digit row: unshifted keys are symbols, digits need Shift", () => {
    expect(matches("1", { key: "&", code: "Digit1" })).toBe(false);
    expect(matches("shift+1", { key: "1", code: "Digit1", shiftKey: true })).toBe(true);
    expect(matches("1", { key: "&", code: "Digit1" }, { matchBy: "code" })).toBe(true);
    expect(
      matches("shift+1", { key: "1", code: "Digit1", shiftKey: true }, { matchBy: "code" }),
    ).toBe(true);
  });
  test("AZERTY: key A has code KeyQ", () => {
    const ev = { key: "a", code: "KeyQ" };
    expect(matches("a", ev)).toBe(true);
    expect(matches("q", ev)).toBe(false);
    expect(matches("q", ev, { matchBy: "code" })).toBe(true);
  });
  test("Dvorak: physical S key produces o", () => {
    const ev = { key: "o", code: "KeyS" };
    expect(matches("o", ev)).toBe(true);
    expect(matches("s", ev, { matchBy: "code" })).toBe(true);
    expect(matches("s", ev)).toBe(false);
  });
});

describe("matchBy code", () => {
  test("compares event.code exactly and ignores event.key", () => {
    expect(matches("k", { key: "anything", code: "KeyK" }, { matchBy: "code" })).toBe(true);
    expect(matches("k", { key: "k", code: "KeyJ" }, { matchBy: "code" })).toBe(false);
  });
  test("digits map to DigitN", () => {
    expect(matches("5", { key: "%", code: "Digit5" }, { matchBy: "code" })).toBe(true);
  });
  test.each([
    ["/", "Slash"],
    [".", "Period"],
    [";", "Semicolon"],
    ["'", "Quote"],
    ["[", "BracketLeft"],
    ["]", "BracketRight"],
    ["\\", "Backslash"],
    ["-", "Minus"],
    ["=", "Equal"],
    ["`", "Backquote"],
  ])('symbol "%s" maps to %s', (keys, code) => {
    expect(matches(keys, { key: "x", code }, { matchBy: "code" })).toBe(true);
    expect(matches(keys, { key: keys, code: "KeyA" }, { matchBy: "code" })).toBe(false);
  });
  test("named keys and comma use their code", () => {
    expect(matches("space", { key: " ", code: "Space" }, { matchBy: "code" })).toBe(true);
    expect(matches("comma", { key: ",", code: "Comma" }, { matchBy: "code" })).toBe(true);
    expect(matches("f5", { key: "F5", code: "F5" }, { matchBy: "code" })).toBe(true);
  });
  test("Shift is compared exactly", () => {
    expect(matches("/", { key: "?", code: "Slash", shiftKey: true }, { matchBy: "code" })).toBe(
      false,
    );
    expect(
      matches("shift+/", { key: "?", code: "Slash", shiftKey: true }, { matchBy: "code" }),
    ).toBe(true);
  });
  test("a symbol outside the table never matches", () => {
    expect(matches("?", { key: "?", code: "Slash", shiftKey: true }, { matchBy: "code" })).toBe(
      false,
    );
  });
  test("macOS: alt+k does not match key but matches code", () => {
    const ev = { key: "˚", code: "KeyK", altKey: true };
    expect(matches("alt+k", ev, { platform: "mac", matchBy: "key" })).toBe(false);
    expect(matches("alt+k", ev, { platform: "mac", matchBy: "code" })).toBe(true);
  });
  test("macOS AZERTY: the key labelled A has code KeyQ, so alt+q matches by code", () => {
    const ev = { key: "æ", code: "KeyQ", altKey: true };
    expect(matches("alt+q", ev, { platform: "mac", matchBy: "code" })).toBe(true);
    expect(matches("alt+a", ev, { platform: "mac", matchBy: "code" })).toBe(false);
  });
});

describe("assertMatchableByCode", () => {
  test.each(["k", "5", "/", ".", "[", "comma", "space", "escape", "f5", "mod+shift+/", "alt+e"])(
    "accepts %s",
    (keys) => {
      expect(() => assertMatchableByCode(keys, parseKeys(keys))).not.toThrow();
    },
  );
  test.each(["?", "!", "@", "plus", "mod+?"])(
    "rejects %s with a ShortcutParseError that quotes the input",
    (keys) => {
      let thrown: unknown;
      try {
        assertMatchableByCode(keys, parseKeys(keys));
      } catch (error) {
        thrown = error;
      }
      expect(isShortcutParseError(thrown)).toBe(true);
      const message = (thrown as Error).message;
      expect(message).toContain(JSON.stringify(keys));
      expect(message).toContain("shift+");
      expect(message).toContain('matchBy: "key"');
    },
  );
});

describe("purity", () => {
  test("matching does not mutate the event or the parsed shortcut", () => {
    const parsed = parseKeys("mod+shift+k");
    const snapshot = JSON.stringify(parsed);
    const event = createKeyEvent({ key: "K", shiftKey: true, ctrlKey: true });
    const before = JSON.stringify(event);
    matchesEvent(parsed, event, { platform: "other", matchBy: "key" });
    matchesEvent(parsed, event, { platform: "mac", matchBy: "code" });
    expect(JSON.stringify(parsed)).toBe(snapshot);
    expect(JSON.stringify(event)).toBe(before);
    expect(event.preventDefaultCalls).toBe(0);
    expect(Object.isFrozen(parsed)).toBe(false);
  });
  test("works with no window or document at all", () => {
    expect(typeof document).toBe("undefined");
    expect(matches("k", { key: "k" })).toBe(true);
  });
});
