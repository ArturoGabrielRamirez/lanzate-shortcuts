/** Duck-typed view of a DOM element, so the core needs no DOM types. Every member may be missing. */
export interface FocusElement {
  readonly nodeType?: unknown;
  readonly tagName?: unknown;
  readonly type?: unknown;
  readonly isContentEditable?: unknown;
  readonly parentElement?: unknown;
  getAttribute?(name: string): string | null;
  closest?(selector: string): unknown;
}
