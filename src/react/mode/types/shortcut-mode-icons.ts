import type { ReactNode } from "react";
import type { HintMode } from "../../../core/hint-mode/types/hint-mode";

/** Icons per mode (a node, usually an SVG). Overrides the built-in drawn icons; a missing entry keeps the default. */
export type ShortcutModeIcons = Partial<Record<HintMode, ReactNode>>;
