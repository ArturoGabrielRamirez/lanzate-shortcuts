import { spyOn } from "bun:test";

/** Counts of `addEventListener("keydown")` and `removeEventListener("keydown")` calls on one target. */
export function spyKeydown(target: Document) {
  const add = spyOn(target, "addEventListener");
  const remove = spyOn(target, "removeEventListener");
  const count = (spy: typeof add) => spy.mock.calls.filter((call) => call[0] === "keydown").length;
  return {
    adds: () => count(add),
    removes: () => count(remove),
    restore: () => {
      add.mockRestore();
      remove.mockRestore();
    },
  };
}
