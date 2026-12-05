export interface HydrationResult {
  /** The element `hydrateRoot` attached to. Its markup came from `renderToString`. */
  readonly container: HTMLElement;
  /** Every error React passed to `onRecoverableError` (hydration mismatches land here). */
  readonly errors: unknown[];
  /** The server markup that was hydrated. */
  readonly html: string;
  unmount(): Promise<void>;
}
