import { describe, expect, test } from "bun:test";
import { createShortcutRegistry } from "../../../src/core";
import type { ShortcutEntry } from "../../../src/core";
import { selectBarEntries } from "../../../src/react/bar/select-bar-entries";

// No `tests/dom.ts`: the selection is a pure function, so it runs with no DOM.
const noop = () => {};
const make = () => createShortcutRegistry({ platform: "other", warnings: false });
const labels = (entries: readonly { label: string }[]) => entries.map((row) => row.label);
const plain = (entry: ShortcutEntry) => entry.label;

describe("selectBarEntries", () => {
  test("returns an empty list for no entries", () => {
    expect(selectBarEntries([], { getLabel: plain })).toEqual([]);
  });

  test("keeps the entry and its resolved label", () => {
    const registry = make();
    registry.register("mod+s", noop, { label: "Save" });
    const [first] = registry.getActiveShortcuts();
    const rows = selectBarEntries(registry.getActiveShortcuts(), { getLabel: plain });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.entry).toBe(first as ShortcutEntry);
    expect(rows[0]?.label).toBe("Save");
    registry.dispose();
  });

  test("drops entries with no label or an empty label", () => {
    const registry = make();
    registry.register("a", noop, { label: "Alpha" });
    registry.register("b", noop);
    registry.register("c", noop, { label: "" });
    registry.register("d", noop, { label: "Delta" });
    const rows = selectBarEntries(registry.getActiveShortcuts(), { getLabel: plain });
    expect(labels(rows).sort()).toEqual(["Alpha", "Delta"]);
    registry.dispose();
  });

  test("keeps the registry order: newest first inside a scope, top scope first", () => {
    const registry = make();
    registry.register("a", noop, { label: "First" });
    registry.register("b", noop, { label: "Second" });
    registry.pushScope("dialog");
    registry.register("c", noop, { label: "Third", scope: "dialog" });
    const expected = registry.getActiveShortcuts().map((entry) => entry.label);
    const rows = selectBarEntries(registry.getActiveShortcuts(), { getLabel: plain });
    expect(labels(rows)).toEqual(expected as string[]);
    expect(labels(rows)[0]).toBe("Third");
    expect(labels(rows).indexOf("Second")).toBeLessThan(labels(rows).indexOf("First"));
    registry.dispose();
  });

  test("scopes keeps only the listed scopes and the registry order", () => {
    const registry = make();
    registry.register("a", noop, { label: "Global one" });
    registry.pushScope("dialog");
    registry.register("b", noop, { label: "Dialog one", scope: "dialog" });
    registry.pushScope("menu");
    registry.register("c", noop, { label: "Menu one", scope: "menu" });
    const entries = registry.getActiveShortcuts();
    expect(labels(selectBarEntries(entries, { scopes: ["dialog"], getLabel: plain }))).toEqual([
      "Dialog one",
    ]);
    expect(
      labels(selectBarEntries(entries, { scopes: ["dialog", "menu"], getLabel: plain })),
    ).toEqual(["Menu one", "Dialog one"]);
    expect(selectBarEntries(entries, { scopes: [], getLabel: plain })).toEqual([]);
    expect(selectBarEntries(entries, { scopes: ["unknown"], getLabel: plain })).toEqual([]);
    expect(selectBarEntries(entries, { scopes: undefined, getLabel: plain })).toHaveLength(3);
    registry.dispose();
  });

  test("the label comes only from getLabel, so a resolver can translate it", () => {
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: false,
      resolveLabel: (label) => `[${label.toUpperCase()}]`,
    });
    registry.register("a", noop, { label: "Open" });
    const rows = selectBarEntries(registry.getActiveShortcuts(), {
      getLabel: (entry) => registry.getLabel(entry),
    });
    expect(labels(rows)).toEqual(["[OPEN]"]);
    registry.dispose();
  });

  test("getLabel decides: an entry whose resolved label is undefined is dropped", () => {
    const registry = make();
    registry.register("a", noop, { label: "Keep" });
    registry.register("b", noop, { label: "Hide" });
    const rows = selectBarEntries(registry.getActiveShortcuts(), {
      getLabel: (entry) => (entry.label === "Hide" ? undefined : entry.label),
    });
    expect(labels(rows)).toEqual(["Keep"]);
    registry.dispose();
  });

  test("does not mutate its input and returns a new list", () => {
    const registry = make();
    registry.register("a", noop, { label: "Alpha" });
    const entries = registry.getActiveShortcuts();
    const copy = [...entries];
    const rows = selectBarEntries(entries, { getLabel: plain });
    expect([...entries]).toEqual(copy);
    expect(rows).not.toBe(entries as unknown);
    registry.dispose();
  });
});
