import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { HINT_MODES } from "../../../src/core";
import type { HintMode } from "../../../src/core";
import { ICON_SHAPES } from "../../../src/react/mode/icons/constants/icon-shapes";
import { ICON_VIEW_BOX } from "../../../src/react/mode/icons/constants/icon-view-box";
import { ModeIcon } from "../../../src/react/mode/icons/mode-icon";

// No DOM: the icons are plain SVG markup, so they render on a server.
const markup = (mode: HintMode) => renderToStaticMarkup(<ModeIcon mode={mode} />);

describe("the drawn mode icons", () => {
  test("there is one shape per hint mode, keyed by the mode, and nothing else", () => {
    expect(Object.keys(ICON_SHAPES).sort()).toEqual([...HINT_MODES].sort());
    expect(ICON_VIEW_BOX).toBe("0 0 24 24");
  });

  test("the three shapes are different, drawn as paths on the 24 grid", () => {
    const signatures = HINT_MODES.map((mode) => ICON_SHAPES[mode].paths.join("|"));
    expect(new Set(signatures).size).toBe(3);
    for (const mode of HINT_MODES) {
      expect(ICON_SHAPES[mode].paths.length).toBeGreaterThan(0);
      for (const path of ICON_SHAPES[mode].paths) expect(path).toMatch(/^M[\d .A-Za-z-]+$/);
    }
  });

  test("the disabled icon is the bar keyboard plus one extra diagonal stroke", () => {
    const bar = ICON_SHAPES.bar.paths;
    const disabled = ICON_SHAPES.disabled.paths;
    expect(disabled.slice(0, bar.length)).toEqual([...bar]);
    expect(disabled).toHaveLength(bar.length + 1);
    expect(disabled.at(-1)).toBe("M3 3L21 21");
  });

  test("the inline icon shares no path with the keyboard", () => {
    const keyboard = new Set(ICON_SHAPES.bar.paths);
    expect(ICON_SHAPES.inline.paths.filter((path) => keyboard.has(path))).toEqual([]);
  });

  test.each<HintMode>(["bar", "inline", "disabled"])(
    "the %s svg is decorative and themeable",
    (mode) => {
      const html = markup(mode);
      expect(html.startsWith("<svg")).toBe(true);
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain('focusable="false"');
      expect(html).toContain('stroke="currentColor"');
      expect(html).toContain('fill="none"');
      expect(html).toContain('viewBox="0 0 24 24"');
      expect(html).toContain(`data-icon="${mode}"`);
      expect(html).toContain('class="ls-mode-icon"');
      expect(html).not.toContain("role=");
      expect(html).not.toContain("<title");
    },
  );

  test.each<HintMode>(["bar", "inline", "disabled"])(
    "the %s svg has no hard-coded size, color or stroke width",
    (mode) => {
      const html = markup(mode);
      expect(html).not.toMatch(/\s(width|height|stroke-width|style)=/);
      expect(html).not.toMatch(/#[0-9a-f]{3,8}|rgb\(|oklch\(/i);
      expect(html.match(/<path /g)).toHaveLength(ICON_SHAPES[mode].paths.length);
    },
  );
});
