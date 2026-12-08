import { fileURLToPath } from "node:url";

export const TOKENS_FILE = fileURLToPath(new URL("../../../tokens/tokens.json", import.meta.url));
