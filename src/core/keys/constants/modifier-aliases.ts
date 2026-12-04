import type { ModifierName } from "../types/modifier-name";

export const MODIFIER_ALIASES: Readonly<Record<string, ModifierName>> = {
  mod: "mod",
  ctrl: "ctrl",
  control: "ctrl",
  alt: "alt",
  option: "alt",
  opt: "alt",
  shift: "shift",
  meta: "meta",
  cmd: "meta",
  command: "meta",
};
