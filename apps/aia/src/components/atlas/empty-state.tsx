"use client";
import { useTurkish } from "../language";

export function EmptyState({
  constraints,
  onReset,
}: {
  constraints: readonly string[];
  onReset: () => void;
}) {
  const tr = useTurkish();
  return (
    <section className="empty-state" aria-labelledby="empty-state-title">
      <h2 id="empty-state-title">{tr ? "Eşleşen özellik yok" : "No capabilities found"}</h2>
      <p>
        {tr ? "Bir filtreyi kaldırmayı veya arama alanını temizlemeyi dene." : "The current constraints do not match a documented capability. Remove a filter or reset the console."}
      </p>
      {constraints.length > 0 ? (
        <p className="empty-state__constraints">
          {tr ? "Etkin filtreler" : "Active constraints"} {constraints.join(", ")}
        </p>
      ) : null}
      <button type="button" onClick={onReset}>
        {tr ? "Filtreleri sıfırla" : "Reset filters"}
      </button>
    </section>
  );
}
