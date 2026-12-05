import { afterEach, describe, expect, test } from "bun:test";
import { createShortcutRegistry } from "../../../src/core";
import { isDevelopment } from "../../../src/core/registry/warnings";

const noop = () => {};
const globals = globalThis as unknown as { process?: unknown };
const originalProcess = Object.getOwnPropertyDescriptor(globalThis, "process");
const originalNodeEnv = process.env.NODE_ENV;

function setNodeEnv(value: string | undefined): void {
  if (value === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = value;
}

afterEach(() => {
  if (originalProcess !== undefined) Object.defineProperty(globalThis, "process", originalProcess);
  setNodeEnv(originalNodeEnv);
});

function removeProcess(): void {
  delete globals.process;
}

describe("isDevelopment", () => {
  test("is true when NODE_ENV is development", () => {
    setNodeEnv("development");
    expect(isDevelopment()).toBe(true);
  });

  test("is true under test and for any value other than production", () => {
    setNodeEnv("test");
    expect(isDevelopment()).toBe(true);
    setNodeEnv("staging");
    expect(isDevelopment()).toBe(true);
  });

  test("is false when NODE_ENV is production", () => {
    setNodeEnv("production");
    expect(isDevelopment()).toBe(false);
  });

  test("is true when NODE_ENV is unset", () => {
    setNodeEnv(undefined);
    expect(isDevelopment()).toBe(true);
  });

  test("is false, without throwing, when process does not exist", () => {
    removeProcess();
    expect(typeof globals.process).toBe("undefined");
    expect(isDevelopment()).toBe(false);
  });

  test("is false when process exists but has no env", () => {
    Object.defineProperty(globalThis, "process", { value: {}, configurable: true, writable: true });
    expect(isDevelopment()).toBe(false);
  });
});

describe("warnings: auto", () => {
  function conflictCount(options: Parameters<typeof createShortcutRegistry>[0]): number {
    const seen: unknown[] = [];
    const registry = createShortcutRegistry({
      platform: "other",
      onWarning: (warning) => seen.push(warning),
      ...options,
    });
    registry.register("a", noop);
    registry.register("a", noop);
    return seen.length;
  }

  test("warns in development and when NODE_ENV is unset", () => {
    setNodeEnv("development");
    expect(conflictCount({})).toBe(1);
    setNodeEnv(undefined);
    expect(conflictCount({ warnings: "auto" })).toBe(1);
  });

  test("is silent in production, also when warnings is undefined", () => {
    setNodeEnv("production");
    expect(conflictCount({})).toBe(0);
    expect(conflictCount({ warnings: "auto" })).toBe(0);
    expect(conflictCount({ warnings: undefined })).toBe(0);
  });

  test("is silent when process does not exist", () => {
    removeProcess();
    expect(conflictCount({})).toBe(0);
  });

  test("true forces the warning in production, false silences it in development", () => {
    setNodeEnv("production");
    expect(conflictCount({ warnings: true })).toBe(1);
    setNodeEnv("development");
    expect(conflictCount({ warnings: false })).toBe(0);
  });

  test("true works even when process does not exist", () => {
    removeProcess();
    expect(conflictCount({ warnings: true })).toBe(1);
  });

  test("the choice is read when a warning is raised, not when the registry is created", () => {
    setNodeEnv("production");
    const seen: unknown[] = [];
    const registry = createShortcutRegistry({
      platform: "other",
      onWarning: (warning) => seen.push(warning),
    });
    setNodeEnv("development");
    registry.register("a", noop);
    registry.register("a", noop);
    expect(seen).toHaveLength(1);
  });
});
