"use client";
import { useTurkish } from "../language";
import { inTurkish, levels } from "@/lib/learn/turkish";
import { LearnLink as Link } from "./learn-link";
import { learnDataset as english } from "@/data/learn";
import {
  getAdjacentConcepts,
  getCategoryById,
  getConceptById,
  getRelatedConcepts,
} from "@/lib/learn/selectors";
import { DiagramBlock } from "@/components/learn/diagram-block";
import { QuizRunner } from "@/components/learn/quiz-runner";
import { ConceptReviewButton } from "@/components/learn/concept-review-button";
import { RichText } from "@/components/learn/rich-text";
import type { Concept } from "@/data/learn/schema";

const relationLabel: Record<Concept["relations"][number]["kind"], string> = {
  prerequisite: "Prerequisite",
  related: "Related",
  deepens: "Deepens",
};

export function ConceptView({ slug }: { slug: string }) {
  const tr = useTurkish();
  const learnDataset = tr ? inTurkish(english) : english;
  const concept = getConceptById(learnDataset, slug);
  if (!concept) return null;
  const category = getCategoryById(learnDataset, concept.categoryId);
  const related = getRelatedConcepts(learnDataset, concept.id);
  const { previous, next } = getAdjacentConcepts(learnDataset, concept.id);
  const referenceRecords = concept.referenceIds
    .map((id) => learnDataset.references.find((r) => r.id === id))
    .filter((r): r is (typeof learnDataset.references)[number] => Boolean(r));

  return (
    <article className="learn-concept">
      <nav className="learn-breadcrumb" aria-label={tr ? "Gezinme yolu" : "Breadcrumb"}>
        <Link href="/learn">{tr ? "Öğren" : "Learn"}</Link>
        <span aria-hidden="true">›</span>
        {category ? (
          <>
            <Link href={`/learn?category=${category.id}`}>{category.name}</Link>
            <span aria-hidden="true">›</span>
          </>
        ) : null}
        <span aria-current="page">{concept.title}</span>
      </nav>

      <header className="learn-concept__header">
        <div className="learn-concept__meta">
          {category ? (
            <Link href={`/learn?category=${category.id}`} className="learn-pill learn-pill--category">
              {category.shortName}
            </Link>
          ) : null}
          <span className={`learn-pill learn-pill--${concept.difficulty}`}>
            {tr ? levels[concept.difficulty] : concept.difficulty}
          </span>
          <span className="learn-concept__time">{concept.estimatedMinutes} {tr ? "dk okuma" : "min read"}</span>
        </div>
        <h1>{concept.title}</h1>
        <p className="learn-concept__summary">{concept.summary}</p>
        <ConceptReviewButton conceptId={concept.id} />
      </header>

      <section className="learn-concept__body" aria-label={tr ? "Açıklama" : "Explanation"}>
        <RichText content={concept.explanation} />
      </section>

      {concept.example ? (
        <aside className="learn-example" aria-label={tr ? "Çözümlü örnek" : "Worked example"}>
          <h2>{tr ? "Çözümlü örnek" : "Worked example"}</h2>
          <h3>{concept.example.title}</h3>
          <RichText content={concept.example.body} />
        </aside>
      ) : null}

      {concept.diagrams.length > 0 ? (
        <section className="learn-concept__diagrams" aria-label={tr ? "Şemalar" : "Diagrams"}>
          {tr && <p>Özgün şemalar · EN</p>}
          {concept.diagrams.map((d) => (
            <div key={d.id} lang="en"><DiagramBlock diagram={d} /></div>
          ))}
        </section>
      ) : null}

      <section className="learn-concept__takeaways" aria-label={tr ? "İleri düzey not" : "Key takeaways"}>
        <h2>{tr ? "İleri düzey not" : "Key takeaways"}</h2>
        <ul>
          {concept.keyTakeaways.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section className="learn-concept__quiz" aria-label={tr ? "Kendini sına" : "Self-check quiz"}>
        <QuizRunner conceptId={concept.id} items={concept.quiz} />
      </section>

      {related.length > 0 ? (
        <section className="learn-concept__related" aria-label={tr ? "İlgili kavramlar" : "Related concepts"}>
          <h2>{tr ? "İlgili kavramlar" : "Related concepts"}</h2>
          <ul>
            {related.map(({ relation, concept: c }) => (
              <li key={c.id}>
                <span className="learn-pill learn-pill--category">
                  {tr ? ({prerequisite: "Ön koşul", related: "İlişkili", deepens: "İleri"})[relation.kind] : relationLabel[relation.kind]}
                </span>
                <Link href={`/learn/${c.id}`}>{c.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="learn-concept__references" aria-label={tr ? "Kaynaklar" : "References"}>
        <h2>{tr ? "Kaynaklar" : "References"}</h2>
        <ol>
          {referenceRecords.map((r) => (
            <li key={r.id}>
              <a href={r.url} target="_blank" rel="noreferrer">
                {r.title}
              </a>
              <span className="learn-concept__ref-meta"> — {r.publisher}</span>
              {r.note && !tr ? <p className="learn-concept__ref-note">{r.note}</p> : null}
            </li>
          ))}
        </ol>
        <p className="learn-concept__verified">
          {tr ? "Son kaynak kontrolü" : "Last verified"} {concept.verifiedAt}.
        </p>
      </section>

      <nav className="learn-concept__pager" aria-label={tr ? "Dersler arasında gezin" : "Concept navigation"}>
        {previous ? (
          <Link href={`/learn/${previous.id}`} className="learn-pager__link learn-pager__link--prev">
            <span>{tr ? "← Önceki" : "← Previous"}</span>
            <strong>{previous.title}</strong>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/learn/${next.id}`} className="learn-pager__link learn-pager__link--next">
            <span>{tr ? "Sonraki →" : "Next →"}</span>
            <strong>{next.title}</strong>
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </article>
  );
}
