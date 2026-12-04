import type { MatchBy } from "./match-by";
import type { Platform } from "./platform";

export interface MatchOptions {
  readonly platform: Platform;
  readonly matchBy: MatchBy;
}
