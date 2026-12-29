"use client";
import { useTurkish } from "../language";

import { LearnLink as Link } from "./learn-link";
import { useProgress } from "@/components/learn/progress-provider";

export function LearnStatsBanner() {
  const tr = useTurkish();
  const { summary, ready } = useProgress();
  if (!ready) return null;
  return (
    <aside className="learn-banner" aria-label={tr ? "İlerleme özeti" : "Learning progress summary"}>
      <div className="learn-banner__cell">
        <span className="learn-banner__label">{tr ? "Bugün" : "Due today"}</span>
        <strong className="learn-banner__big">{summary.due}</strong>
      </div>
      <div className="learn-banner__cell">
        <span className="learn-banner__label">{tr ? "Öğreniliyor" : "Learning"}</span>
        <strong className="learn-banner__big">{summary.learning}</strong>
      </div>
      <div className="learn-banner__cell">
        <span className="learn-banner__label">{tr ? "Öğrenildi" : "Mastered"}</span>
        <strong className="learn-banner__big">{summary.mastered}</strong>
      </div>
      <div className="learn-banner__cell">
        <span className="learn-banner__label">{tr ? "Doğru yanıt oranı" : "Quiz accuracy"}</span>
        <strong className="learn-banner__big">
          {Math.round(summary.accuracy * 100)}%
        </strong>
      </div>
      <Link href="/learn/review" className="learn-banner__cta">
        {tr ? "Tekrara geç" : "Open review"}
      </Link>
    </aside>
  );
}
