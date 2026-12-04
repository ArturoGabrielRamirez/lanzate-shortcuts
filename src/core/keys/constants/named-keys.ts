import type { NamedKey } from "../types/named-key";

export const NAMED_KEYS: Readonly<Record<string, NamedKey>> = {
  escape: { display: "Esc", aria: "Escape", eventKey: "Escape", eventCode: "Escape" },
  enter: { display: "Enter", aria: "Enter", eventKey: "Enter", eventCode: "Enter" },
  space: { display: "Space", aria: "Space", eventKey: " ", eventCode: "Space" },
  tab: { display: "Tab", aria: "Tab", eventKey: "Tab", eventCode: "Tab" },
  backspace: {
    display: "Backspace",
    aria: "Backspace",
    eventKey: "Backspace",
    eventCode: "Backspace",
  },
  delete: { display: "Del", aria: "Delete", eventKey: "Delete", eventCode: "Delete" },
  arrowup: { display: "↑", aria: "ArrowUp", eventKey: "ArrowUp", eventCode: "ArrowUp" },
  arrowdown: { display: "↓", aria: "ArrowDown", eventKey: "ArrowDown", eventCode: "ArrowDown" },
  arrowleft: { display: "←", aria: "ArrowLeft", eventKey: "ArrowLeft", eventCode: "ArrowLeft" },
  arrowright: { display: "→", aria: "ArrowRight", eventKey: "ArrowRight", eventCode: "ArrowRight" },
  home: { display: "Home", aria: "Home", eventKey: "Home", eventCode: "Home" },
  end: { display: "End", aria: "End", eventKey: "End", eventCode: "End" },
  pageup: { display: "PageUp", aria: "PageUp", eventKey: "PageUp", eventCode: "PageUp" },
  pagedown: { display: "PageDown", aria: "PageDown", eventKey: "PageDown", eventCode: "PageDown" },
  insert: { display: "Insert", aria: "Insert", eventKey: "Insert", eventCode: "Insert" },
  plus: { display: "+", aria: "Plus", eventKey: "+" },
  comma: { display: ",", aria: ",", eventKey: ",", eventCode: "Comma" },
};
