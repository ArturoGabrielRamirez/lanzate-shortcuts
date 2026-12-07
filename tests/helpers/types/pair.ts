import type { TokenScheme } from "./token-scheme";

// A pair of the spec section 7 list. `min` is 4.5 for text and 3 for non-text. `null` marks a decorative border: the
// text or the shape next to it carries the meaning, so the ratio is only checked to be computable and recorded.
export interface Pair {
  readonly name: string;
  readonly fg: string;
  readonly bg: string;
  readonly min: number | null;
  // A documented brand exception: the ratio is asserted to be exactly the known measured value (2 decimals) per scheme
  // instead of meeting `min`, so any change to the pair is noticed.
  readonly exception?: Readonly<Record<TokenScheme, number>>;
}
