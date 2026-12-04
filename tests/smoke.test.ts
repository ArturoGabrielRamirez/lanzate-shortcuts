import { cleanupDom, setupDom } from "./dom";
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import * as core from "../src/core";
import * as react from "../src/react";

beforeAll(setupDom);
afterAll(cleanupDom);

describe("package entry points", () => {
  test("core and react entry points load", () => {
    expect(core).toBeDefined();
    expect(react).toBeDefined();
  });

  test("tests run with a DOM", () => {
    const event = new KeyboardEvent("keydown", { key: "k", ctrlKey: true });
    expect(event.key).toBe("k");
    expect(document.body).toBeDefined();
  });
});
