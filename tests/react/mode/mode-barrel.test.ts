import { describe, expect, test } from "bun:test";
import * as react from "../../../src/react";

// No DOM: the barrel is only a list of exports.
describe("the React barrel after the mode controls", () => {
  test("exports the three mode controls", () => {
    expect(typeof react.ShortcutModeToggle).toBe("object");
    expect(typeof react.ShortcutModeCycle).toBe("object");
    expect(typeof react.ShortcutModeSelect).toBe("object");
  });

  test("keeps the private hook and the drawn icons out of the public API", () => {
    const names = Object.keys(react);
    for (const privateName of [
      "useModeControl",
      "ModeIcon",
      "ICON_SHAPES",
      "ICON_VIEW_BOX",
      "DEFAULT_CONTROL_MODES",
      "DEFAULT_CYCLE_SIZE",
      "DEFAULT_TOGGLE_SIZE",
    ]) {
      expect(names).not.toContain(privateName);
    }
  });
});
