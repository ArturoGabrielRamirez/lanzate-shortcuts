import { act } from "@testing-library/react";
import type { ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import type { HydrationResult } from "./types/hydration-result";

/**
 * Server-renders `serverUi`, puts the markup in a container and hydrates it with `clientUi` (the same tree by
 * default). Errors are collected with `onRecoverableError`: under Bun a `console.error` spy cannot see hydration
 * errors, because React 19 reports them through `reportError`.
 */
export async function hydrateWithErrors(
  serverUi: ReactNode,
  clientUi: ReactNode = serverUi,
): Promise<HydrationResult> {
  const html = renderToString(serverUi);
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.appendChild(container);
  const errors: unknown[] = [];
  let root: ReturnType<typeof hydrateRoot> | undefined;
  await act(async () => {
    root = hydrateRoot(container, clientUi, {
      onRecoverableError: (error) => {
        errors.push(error);
      },
    });
  });
  return {
    container,
    errors,
    html,
    async unmount() {
      await act(async () => {
        root?.unmount();
      });
      container.remove();
    },
  };
}
