"use client";

import { createContext, useContext, useEffect, Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { ModelLocale } from "@/lib/labels";

const Language = createContext<ModelLocale>("en");

export function useTurkish() {
  return useContext(Language) === "tr";
}

// Isolate query reading from the static export. Switching language keeps the same
// component tree, including in-progress reviews and an expanded evidence row.
function QueryLanguage({ report }: { report: (value: ModelLocale) => void }) {
  const tr = useSearchParams().get("lang") === "tr";
  useEffect(() => {
    const next = tr ? "tr" : "en";
    document.documentElement.lang = next;
    report(next);
  }, [report, tr]);
  return null;
}

export function LanguageRoot({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<ModelLocale>("en");
  return (
    <Language.Provider value={locale}>
      <Suspense fallback={null}><QueryLanguage report={setLocale} /></Suspense>
      {children}
    </Language.Provider>
  );
}
