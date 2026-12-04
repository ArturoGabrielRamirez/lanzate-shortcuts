import { expect, test } from "bun:test";
import * as core from "../src/core";

// Guards the rule that the core must not need a DOM: no test file that imports it registers one.
test("core loads without a DOM", () => {
  expect(core).toBeDefined();
  expect(typeof document).toBe("undefined");
});
