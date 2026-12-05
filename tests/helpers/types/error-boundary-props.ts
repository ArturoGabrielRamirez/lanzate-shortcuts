import type { ReactNode } from "react";

export interface ErrorBoundaryProps {
  children: ReactNode;
  onError: (error: unknown) => void;
}
