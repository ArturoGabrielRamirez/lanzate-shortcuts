import { cleanupDom, setupDom } from "../../dom";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { isEditableTarget, isInsideSelector } from "../../../src/core/keys/focus";
import { createKeyEvent } from "../../helpers/key-event";

beforeAll(setupDom);
afterAll(cleanupDom);

beforeEach(() => {
  document.body.innerHTML = "";
});

function add<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  parent: Element = document.body,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
  parent.appendChild(element);
  return element;
}

const eventOn = (target: unknown) => createKeyEvent({ target });

describe("isEditableTarget: text-like controls block", () => {
  test.each([
    "text",
    "search",
    "email",
    "url",
    "tel",
    "password",
    "number",
    "date",
    "time",
    "month",
    "week",
  ])("input type=%s blocks", (type) => {
    expect(isEditableTarget(eventOn(add("input", { type })))).toBe(true);
  });
  test("input with no type or an unknown type blocks", () => {
    expect(isEditableTarget(eventOn(add("input")))).toBe(true);
    expect(isEditableTarget(eventOn(add("input", { type: "bogus" })))).toBe(true);
  });
  test("input type is case-insensitive", () => {
    expect(isEditableTarget(eventOn(add("input", { type: "CHECKBOX" })))).toBe(false);
    expect(isEditableTarget(eventOn(add("input", { type: "TEXT" })))).toBe(true);
  });
  test("textarea and select block", () => {
    expect(isEditableTarget(eventOn(add("textarea")))).toBe(true);
    expect(isEditableTarget(eventOn(add("select")))).toBe(true);
  });
});

describe("isEditableTarget: non-text controls do not block", () => {
  test.each(["checkbox", "radio", "button", "range", "color", "file", "image", "submit", "reset"])(
    "input type=%s does not block",
    (type) => {
      expect(isEditableTarget(eventOn(add("input", { type })))).toBe(false);
    },
  );
  test("button, link and plain div do not block", () => {
    expect(isEditableTarget(eventOn(add("button")))).toBe(false);
    expect(isEditableTarget(eventOn(add("a", { href: "#x" })))).toBe(false);
    expect(isEditableTarget(eventOn(add("div")))).toBe(false);
  });
});

describe("isEditableTarget: contenteditable", () => {
  test('contenteditable="" and "true" block', () => {
    expect(isEditableTarget(eventOn(add("div", { contenteditable: "" })))).toBe(true);
    expect(isEditableTarget(eventOn(add("div", { contenteditable: "true" })))).toBe(true);
    expect(isEditableTarget(eventOn(add("div", { contenteditable: "plaintext-only" })))).toBe(true);
  });
  test('contenteditable="false" does not block', () => {
    expect(isEditableTarget(eventOn(add("div", { contenteditable: "false" })))).toBe(false);
    expect(isEditableTarget(eventOn(add("div", { contenteditable: "FALSE" })))).toBe(false);
  });
  test("a descendant of an editable region blocks", () => {
    const host = add("div", { contenteditable: "true" });
    const inner = add("span", {}, add("p", {}, host));
    expect(isEditableTarget(eventOn(inner))).toBe(true);
  });
  test('a contenteditable="false" island nested in an editable region does not block', () => {
    const host = add("div", { contenteditable: "true" });
    const island = add("div", { contenteditable: "false" }, host);
    expect(isEditableTarget(eventOn(add("span", {}, island)))).toBe(false);
    expect(isEditableTarget(eventOn(island))).toBe(false);
  });
  test('an editable region nested in a contenteditable="false" parent blocks', () => {
    const outer = add("div", { contenteditable: "false" });
    expect(isEditableTarget(eventOn(add("div", { contenteditable: "true" }, outer)))).toBe(true);
  });
  test("isContentEditable true on a duck-typed element blocks", () => {
    const fake = { nodeType: 1, tagName: "DIV", isContentEditable: true };
    expect(isEditableTarget(eventOn(fake))).toBe(true);
  });
});

describe("isEditableTarget: targets", () => {
  test.each([["document"], ["window"], ["null"], ["undefined"], ["string"], ["number"]])(
    "non-element target (%s) is never editable",
    (name) => {
      const targets: Record<string, unknown> = {
        document,
        window,
        null: null,
        undefined,
        string: "input",
        number: 1,
      };
      expect(isEditableTarget(eventOn(targets[name]))).toBe(false);
    },
  );
  test("an object with tagName but no nodeType is not an element", () => {
    expect(isEditableTarget(eventOn({ tagName: "INPUT" }))).toBe(false);
  });
  test("composedPath()[0] wins over event.target (shadow DOM retargeting)", () => {
    const host = add("div");
    const root = host.attachShadow({ mode: "open" });
    const input = document.createElement("input");
    input.setAttribute("type", "text");
    root.appendChild(input);
    const event = createKeyEvent({
      target: host,
      composedPath: () => [input, root, host, document, window],
    });
    expect(isEditableTarget(event)).toBe(true);
    expect(isEditableTarget(eventOn(host))).toBe(false);
  });
  test("falls back to event.target when composedPath()[0] is not an element", () => {
    const input = add("input", { type: "text" });
    const event = createKeyEvent({ target: input, composedPath: () => [window] });
    expect(isEditableTarget(event)).toBe(true);
    expect(isEditableTarget(createKeyEvent({ target: input, composedPath: () => [] }))).toBe(true);
  });
  test("a composed path pointing to a non-editable element overrides an editable event.target", () => {
    const input = add("input", { type: "text" });
    const div = add("div");
    expect(isEditableTarget(createKeyEvent({ target: input, composedPath: () => [div] }))).toBe(
      false,
    );
  });
  test("does not mutate the event or the element", () => {
    const input = add("input", { type: "text" });
    const html = document.body.innerHTML;
    const event = eventOn(input);
    isEditableTarget(event);
    expect(document.body.innerHTML).toBe(html);
    expect(event.preventDefaultCalls).toBe(0);
  });
});

describe("isInsideSelector", () => {
  const never = (): void => {
    throw new Error("onInvalid must not be called");
  };

  test("true when the target itself or an ancestor matches", () => {
    const panel = add("div", { class: "no-keys" });
    const button = add("button", {}, add("div", {}, panel));
    expect(isInsideSelector(eventOn(button), [".no-keys"], never)).toBe(true);
    expect(isInsideSelector(eventOn(panel), [".no-keys"], never)).toBe(true);
  });
  test("false when nothing matches", () => {
    expect(isInsideSelector(eventOn(add("button")), [".no-keys"], never)).toBe(false);
  });
  test("false for an empty selector list", () => {
    expect(isInsideSelector(eventOn(add("button")), [], never)).toBe(false);
  });
  test("any of several selectors is enough", () => {
    const target = add("button", { "data-x": "1" });
    expect(isInsideSelector(eventOn(target), [".nope", "[data-x]"], never)).toBe(true);
  });
  test("non-element targets are never inside", () => {
    expect(isInsideSelector(eventOn(document), ["body"], never)).toBe(false);
    expect(isInsideSelector(eventOn(null), ["body"], never)).toBe(false);
  });
  test("an element without closest is never inside", () => {
    expect(isInsideSelector(eventOn({ nodeType: 1, tagName: "DIV" }), ["div"], never)).toBe(false);
  });
  test("uses composedPath()[0] through shadow DOM", () => {
    const host = add("div");
    const root = host.attachShadow({ mode: "open" });
    const wrapper = document.createElement("div");
    wrapper.className = "skip";
    const button = document.createElement("button");
    wrapper.appendChild(button);
    root.appendChild(wrapper);
    const event = createKeyEvent({
      target: host,
      composedPath: () => [button, wrapper, root, host],
    });
    expect(isInsideSelector(event, [".skip"], never)).toBe(true);
    expect(isInsideSelector(eventOn(host), [".skip"], never)).toBe(false);
  });
  test("an invalid selector calls onInvalid with the selector and is ignored", () => {
    const seen: string[] = [];
    const target = add("button", { class: "ok" });
    const result = isInsideSelector(eventOn(target), ["[[bad", ".ok"], (selector, error) => {
      seen.push(selector);
      expect(error).toBeDefined();
    });
    expect(seen).toEqual(["[[bad"]);
    expect(result).toBe(true);
  });
  test("an invalid selector alone gives false", () => {
    const seen: string[] = [];
    expect(isInsideSelector(eventOn(add("button")), ["[[bad"], (s) => seen.push(s))).toBe(false);
    expect(seen).toEqual(["[[bad"]);
  });
  test("does not mutate the DOM", () => {
    const target = add("button", { class: "ok" });
    const html = document.body.innerHTML;
    isInsideSelector(eventOn(target), [".ok"], never);
    expect(document.body.innerHTML).toBe(html);
  });
});
