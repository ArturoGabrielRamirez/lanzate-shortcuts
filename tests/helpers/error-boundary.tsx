import { Component } from "react";
import type { ReactNode } from "react";
import type { ErrorBoundaryProps } from "./types/error-boundary-props";

/** Reports the error it catches to `onError` and renders nothing after that. */
// React error boundaries can only be class components, so the repo's "no classes" lint rule is off for this one.
// eslint-disable-next-line no-restricted-syntax
export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    this.props.onError(error);
  }

  override render(): ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}
