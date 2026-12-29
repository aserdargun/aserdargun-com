"use client";
import { useTurkish } from "../language";
import { LearnLink as Link } from "./learn-link";
import { StatsPanel } from "@/components/learn/stats-panel";

export function StatsPageView() {
  const tr = useTurkish();
  return (
    <div className="learn-stats-page">
      <header className="learn-page__hero">
        <p className="learn-page__eyebrow">{tr ? "Öğren · İlerleme" : "Learn · Progress"}</p>
        <h1>{tr ? "Şimdiye kadar öğrendiklerin" : "What you have learned so far"}</h1>
        <p className="learn-page__lede">
          {tr ? "İlerleme bu tarayıcıda saklanır. Sıfırlama yalnızca buradaki çalışma geçmişini siler." : "Your progress is stored only in this browser. Reset to wipe local state without affecting the rest of the atlas."}
        </p>
        <div className="learn-page__actions">
          <Link href="/learn" className="learn-cta learn-cta--ghost">
            {tr ? "Kavramları incele" : "Browse concepts"}
          </Link>
          <Link href="/learn/review" className="learn-cta learn-cta--primary">
            {tr ? "Bugünün tekrarını aç" : "Open today’s review"}
          </Link>
        </div>
      </header>
      <StatsPanel />
    </div>
  );
}
