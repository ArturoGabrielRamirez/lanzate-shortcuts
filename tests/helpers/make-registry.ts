import { createShortcutRegistry } from "../../src/core";

export const noop = () => {};

export function make() {
  return createShortcutRegistry({ platform: "other", warnings: false });
}
