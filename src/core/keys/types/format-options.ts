import type { Platform } from "./platform";

export interface FormatOptions {
  platform?: Platform | undefined; // default: detectPlatform()
}
