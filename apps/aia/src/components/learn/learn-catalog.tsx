"use client";
import { useTurkish } from "../language";
import { inTurkish, levels } from "@/lib/learn/turkish";
import { publicPath } from "@/lib/public-path";

import { LearnLink as Link } from "./learn-link";
import { useSearchParams } from "next/navigation";
import { ConceptCard } from "@/components/learn/concept-card";
import { learnDataset as english } from "@/data/learn";
import { listConceptsByCategory, searchConcepts } from "@/lib/learn/selectors";

const difficulties = ["intro", "core", "advanced"] as const;

export function LearnCatalog() {
  const tr = useTurkish();
  const learnDataset = tr ? inTurkish(english) : english;
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const requestedDifficulty = searchParams.get("difficulty");
  const difficulty = difficulties.includes(
    requestedDifficulty as (typeof difficulties)[number],
  )
    ? (requestedDifficulty as (typeof difficulties)[number])
    : "all";
  const requestedCategory = searchParams.get("category");
  const categoryId = learnDataset.categories.some((category) => category.id === requestedCategory)
    ? requestedCategory! : "all";

  const filtered = searchConcepts(learnDataset, q, difficulty, categoryId);
  const grouped = listConceptsByCategory(learnDataset);
  const hasFilters = q || difficulty !== "all" || categoryId !== "all";

  return (
    <>
      <form key={`${q}:${difficulty}:${categoryId}`} className="learn-filters" method="get" action={publicPath("/learn")}>
        {tr && <input type="hidden" name="lang" value="tr" />}
        <label className="learn-filters__field">
          <span>{tr ? "Ara" : "Search"}</span>
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder={tr ? "Örneğin dikkat, RAG, vektör" : "e.g. attention, RAG, tokenization"}
            autoComplete="off"
          />
        </label>
        <label className="learn-filters__field">
          <span>{tr ? "Düzey" : "Difficulty"}</span>
          <select name="difficulty" defaultValue={difficulty}>
            <option value="all">{tr ? "Tüm düzeyler" : "All levels"}</option>
            {difficulties.map((value) => (
              <option key={value} value={value}>
                {tr ? levels[value] : value.charAt(0).toUpperCase() + value.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <label className="learn-filters__field">
          <span>{tr ? "Kategori" : "Category"}</span>
          <select name="category" defaultValue={categoryId}>
            <option value="all">{tr ? "Tüm kategoriler" : "All categories"}</option>
            {learnDataset.categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="learn-filters__submit">
          {tr ? "Uygula" : "Apply"}
        </button>
      </form>

      {filtered.length === 0 ? (
        <div className="learn-empty">
          <h2>{tr ? "Bu filtrelerle eşleşen kavram yok." : "No concepts match your filters."}</h2>
          <p>{tr ? "Aramayı temizle veya başka bir kategori seç." : "Try clearing the search or picking a different category."}</p>
          <Link href="/learn" className="learn-cta learn-cta--ghost">
            {tr ? "Filtreleri temizle" : "Clear filters"}
          </Link>
        </div>
      ) : (
        <div className="learn-results">
          {hasFilters ? (
            <>
              <p className="learn-results__count">
                {filtered.length} {tr ? "sonuç" : filtered.length === 1 ? "match" : "matches"}
              </p>
              <div className="learn-grid">
                {filtered.map(({ concept, category }) => (
                  <ConceptCard
                    key={concept.id}
                    concept={concept}
                    category={category}
                    dataset={learnDataset}
                  />
                ))}
              </div>
            </>
          ) : (
            grouped.map(({ category, concepts }) =>
              concepts.length === 0 ? null : (
                <section key={category.id} className="learn-section">
                  <header className="learn-section__header">
                    <h2>{category.name}</h2>
                    <p>{category.description}</p>
                  </header>
                  <div className="learn-grid">
                    {concepts.map((concept) => (
                      <ConceptCard
                        key={concept.id}
                        concept={concept}
                        category={category}
                        dataset={learnDataset}
                      />
                    ))}
                  </div>
                </section>
              ),
            )
          )}
        </div>
      )}
    </>
  );
}
