"use client";
import { useTurkish } from "../language";
import { LearnLink as Link } from "./learn-link";
import { Suspense } from "react";
import { LearnCatalog } from "@/components/learn/learn-catalog";
import { LearnStatsBanner } from "@/components/learn/learn-stats-banner";

export function LearnPageView() {
  const tr = useTurkish();
  return (
    <div className="learn-page">
      <header className="learn-page__hero">
        <p className="learn-page__eyebrow">{tr ? "Öğren · Yapay zekâ" : "Learn · AI/ML"}</p>
        <h1>{tr ? "Yapay zekâyı kavram kavram öğren." : "Understand AI, one concept at a time."}</h1>
        <p className="learn-page__lede">
          {tr ? "15 kavramı örnekler, şemalar ve kısa sorularla çalış. Her derste kaynaklara ulaşabilirsin. SM-2 tabanlı tekrar takvimin yalnızca bu tarayıcıda saklanır." : "Explore 15 concepts behind modern language models with primary references, explanatory diagrams, and self-check quizzes. Diagrams simplify the systems they describe. Reviews use an SM-2 scheduling adaptation; progress stays in this browser and is not synced across devices."}
        </p>

        <p className="learn-page__language-note">
          {tr ? "Önce büyük dil modeliyle başla. Sonra bir metnin nasıl parçalandığını incele. Özgün şemalardaki etiketler İngilizcedir." : "Start with language models, then see how a sentence becomes tokens."}
        </p>

        <div className="learn-page__actions">
          <Link href="/learn/review" className="learn-cta learn-cta--primary">
            {tr ? "Bugünün tekrarına başla" : "Start today’s review"}
          </Link>
          <Link href="/learn/stats" className="learn-cta learn-cta--ghost">
            {tr ? "İlerlemeyi gör" : "See progress"}
          </Link>
        </div>
      </header>

      <LearnStatsBanner />

      <Suspense
        fallback={
          <div className="learn-empty" role="status">
            <p>{tr ? "Kavramlar yükleniyor…" : "Loading the concept catalog…"}</p>
          </div>
        }
      >
        <LearnCatalog />
      </Suspense>
    </div>
  );
}
