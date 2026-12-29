"use client";
import { useTurkish } from "../language";

import type { ReactNode } from "react";

export function MobileFilterSheet({ children }: { children: ReactNode }) {
  const tr = useTurkish();
  return (
    <details className="mobile-filter-sheet">
      <summary>{tr ? "Diğer filtreler" : "More filters"}</summary>
      <div
        className="mobile-filter-sheet__panel"
        aria-label={tr ? "Erişim, karşılaştırma ve güncellik filtreleri" : "Availability, comparison, and freshness filters"}
      >
        {children}
      </div>
    </details>
  );
}
