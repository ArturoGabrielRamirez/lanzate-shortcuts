import { describe, expect, test } from "bun:test";
import { createShortcutRegistry } from "../../../src/core";
import { createCollectingRegistry } from "../../helpers/collecting-registry";
import { createKeyEvent } from "../../helpers/key-event";
import { press } from "../../helpers/press";

const noop = () => {};

function make() {
  return createShortcutRegistry({ platform: "other", warnings: false });
}

/** A plain object that looks enough like a DOM element for the duck-typed focus rules. */
function element(init: {
  tagName: string;
  type?: string;
  contenteditable?: string;
  parentElement?: unknown;
  closest?: (selector: string) => unknown;
}) {
  return {
    nodeType: 1,
    tagName: init.tagName,
    type: init.type,
    parentElement: init.parentElement ?? null,
    getAttribute: (name: string) =>
      name === "contenteditable" ? (init.contenteditable ?? null) : null,
    closest: init.closest ?? (() => null),
  };
}

describe("matching and the return value", () => {
  test("returns true when a handler ran and false when nothing matched", () => {
    const registry = make();
    let ran = 0;
    registry.register("a", () => (ran += 1));
    expect(registry.dispatch(press("a"))).toBe(true);
    expect(registry.dispatch(press("b"))).toBe(false);
    expect(ran).toBe(1);
  });

  test("a disabled shortcut is not matched", () => {
    const registry = make();
    const handle = registry.register("a", noop, { enabled: false });
    expect(registry.dispatch(press("a"))).toBe(false);
    handle.update({ enabled: true });
    expect(registry.dispatch(press("a"))).toBe(true);
  });

  test("the highest registration order wins inside one scope", () => {
    const registry = make();
    const calls: string[] = [];
    registry.register("a", () => calls.push("first"));
    registry.register("a", () => calls.push("second"));
    registry.dispatch(press("a"));
    expect(calls).toEqual(["second"]);
  });

  test("update keeps the order, so a re-render does not change who wins", () => {
    const registry = make();
    const calls: string[] = [];
    const first = registry.register("a", () => calls.push("first"));
    registry.register("a", () => calls.push("second"));
    first.update({ label: "Touched" });
    registry.dispatch(press("a"));
    expect(calls).toEqual(["second"]);
  });

  test("a key entry and a code entry for the same letter: the highest order wins", () => {
    const registry = make();
    const calls: string[] = [];
    registry.register("a", () => calls.push("key"));
    registry.register("a", () => calls.push("code"), { matchBy: "code" });
    registry.dispatch(press("a"));
    registry.register("a", () => calls.push("key again"));
    registry.dispatch(press("a"));
    expect(calls).toEqual(["code", "key again"]);
  });

  test("non-QWERTY: matchBy key follows the keycap and matchBy code follows the position", () => {
    const registry = make();
    const calls: string[] = [];
    registry.register("a", () => calls.push("key a"));
    registry.register("q", () => calls.push("code q"), { matchBy: "code" });
    // AZERTY: the key labelled A sits where QWERTY has Q.
    registry.dispatch(createKeyEvent({ key: "a", code: "KeyQ" }));
    expect(calls).toEqual(["code q"]);
    // The same physical key matched by keycap only (no code entry): use a fresh registry.
    const other = make();
    other.register("a", () => calls.push("keycap"));
    other.dispatch(createKeyEvent({ key: "a", code: "KeyQ" }));
    expect(calls).toEqual(["code q", "keycap"]);
  });

  test("IME composition never matches", () => {
    const registry = make();
    registry.register("a", noop);
    expect(registry.dispatch(press("a", { isComposing: true }))).toBe(false);
    expect(registry.dispatch(press("a", { keyCode: 229 }))).toBe(false);
  });
});

describe("preventDefault", () => {
  test("is called once by default, before the handler runs", () => {
    const registry = make();
    const seen: number[] = [];
    const event = press("a");
    registry.register("a", () => seen.push(event.preventDefaultCalls));
    registry.dispatch(event);
    expect(seen).toEqual([1]);
    expect(event.preventDefaultCalls).toBe(1);
  });

  test("preventDefault false opts out", () => {
    const registry = make();
    const event = press("a");
    registry.register("a", noop, { preventDefault: false });
    expect(registry.dispatch(event)).toBe(true);
    expect(event.preventDefaultCalls).toBe(0);
  });

  test("an event that matches nothing is not prevented", () => {
    const registry = make();
    registry.register("a", noop);
    const event = press("b");
    registry.dispatch(event);
    expect(event.preventDefaultCalls).toBe(0);
  });
});

describe("key repeat", () => {
  test("a held matched shortcut is consumed: preventDefault, no handler, returns true", () => {
    const registry = make();
    let ran = 0;
    registry.register("a", () => (ran += 1));
    const event = press("a", { repeat: true });
    expect(registry.dispatch(event)).toBe(true);
    expect(ran).toBe(0);
    expect(event.preventDefaultCalls).toBe(1);
  });

  test("a repeat does not call preventDefault when the shortcut opted out, but is still consumed", () => {
    const registry = make();
    let ran = 0;
    registry.register("a", () => (ran += 1), { preventDefault: false });
    const event = press("a", { repeat: true });
    expect(registry.dispatch(event)).toBe(true);
    expect(ran).toBe(0);
    expect(event.preventDefaultCalls).toBe(0);
  });

  test("allowRepeat runs the handler on every repeat", () => {
    const registry = make();
    let ran = 0;
    registry.register("a", () => (ran += 1), { allowRepeat: true });
    registry.dispatch(press("a"));
    registry.dispatch(press("a", { repeat: true }));
    registry.dispatch(press("a", { repeat: true }));
    expect(ran).toBe(3);
  });

  test("a repeat of a key that matches nothing is not consumed", () => {
    const registry = make();
    registry.register("a", noop);
    const event = press("b", { repeat: true });
    expect(registry.dispatch(event)).toBe(false);
    expect(event.preventDefaultCalls).toBe(0);
  });

  test("a repeat is consumed by the winner and does not fall through", () => {
    const registry = make();
    const calls: string[] = [];
    registry.register("a", () => calls.push("global"));
    registry.pushScope("panel");
    registry.register("a", () => calls.push("panel"), { scope: "panel" });
    expect(registry.dispatch(press("a", { repeat: true }))).toBe(true);
    expect(calls).toEqual([]);
  });
});

describe("focus rules", () => {
  test("typing in a text input blocks the shortcut, enableInInputs allows it", () => {
    const registry = make();
    const calls: string[] = [];
    registry.register("a", () => calls.push("blocked"));
    registry.register("b", () => calls.push("allowed"), { enableInInputs: true });
    const target = element({ tagName: "INPUT", type: "text" });
    expect(registry.dispatch(press("a", { target }))).toBe(false);
    expect(registry.dispatch(press("b", { target }))).toBe(true);
    expect(calls).toEqual(["allowed"]);
  });

  test("textarea, select and contenteditable block; a checkbox does not", () => {
    const registry = make();
    registry.register("a", noop);
    expect(registry.dispatch(press("a", { target: element({ tagName: "TEXTAREA" }) }))).toBe(false);
    expect(registry.dispatch(press("a", { target: element({ tagName: "SELECT" }) }))).toBe(false);
    expect(
      registry.dispatch(
        press("a", { target: element({ tagName: "DIV", contenteditable: "true" }) }),
      ),
    ).toBe(false);
    expect(
      registry.dispatch(press("a", { target: element({ tagName: "INPUT", type: "checkbox" }) })),
    ).toBe(true);
  });

  test("a higher entry blocked by focus falls through to a lower one that can fire", () => {
    const registry = make();
    const calls: string[] = [];
    registry.register("a", () => calls.push("global inputs"), { enableInInputs: true });
    registry.pushScope("panel");
    registry.register("a", () => calls.push("panel"), { scope: "panel" });
    const target = element({ tagName: "INPUT", type: "text" });
    expect(registry.dispatch(press("a", { target }))).toBe(true);
    expect(calls).toEqual(["global inputs"]);
  });

  test("ignoreWhenFocusWithin skips the entry when the target is inside a matching element", () => {
    const registry = make();
    let ran = 0;
    registry.register("a", () => (ran += 1), { ignoreWhenFocusWithin: [".editor", ".menu"] });
    const inside = element({
      tagName: "DIV",
      closest: (selector) => (selector === ".menu" ? {} : null),
    });
    const outside = element({ tagName: "DIV" });
    expect(registry.dispatch(press("a", { target: inside }))).toBe(false);
    expect(registry.dispatch(press("a", { target: outside }))).toBe(true);
    expect(ran).toBe(1);
  });

  test("an invalid selector is ignored (the shortcut fires) and warned once across events", () => {
    const { registry, warnings } = createCollectingRegistry();
    let ran = 0;
    registry.register("a", () => (ran += 1), { ignoreWhenFocusWithin: "[[bad" });
    const target = element({
      tagName: "DIV",
      closest: () => {
        throw new SyntaxError("bad selector");
      },
    });
    registry.dispatch(press("a", { target }));
    registry.dispatch(press("a", { target }));
    registry.dispatch(press("a", { target }));
    expect(ran).toBe(3);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]?.code).toBe("invalid-selector");
    expect(warnings[0]?.message).toContain("[[bad");
  });

  test("a non-element target (document-like) is never editable", () => {
    const registry = make();
    registry.register("a", noop);
    expect(registry.dispatch(press("a", { target: { nodeType: 9 } }))).toBe(true);
    expect(registry.dispatch(press("a", { target: null }))).toBe(true);
  });

  test("composedPath()[0] is used as the target (shadow DOM)", () => {
    const registry = make();
    registry.register("a", noop);
    const inner = element({ tagName: "INPUT", type: "text" });
    const host = element({ tagName: "DIV" });
    expect(registry.dispatch(press("a", { target: host, composedPath: () => [inner, host] }))).toBe(
      false,
    );
  });
});
