"use client";
import { useTurkish } from "../language";
import { LearnLink as Link } from "./learn-link";
import { ReviewRunner } from "@/components/learn/review-runner";
import { learnDataset } from "@/data/learn";

export function ReviewPageView() {
  const tr = useTurkish();
  return (
    <div className="learn-review-page">
      <header className="learn-page__hero">
        <p className="learn-page__eyebrow">{tr ? "Öğren · Tekrar" : "Learn · Review"}</p>
        <h1>{tr ? "Bugünün tekrarları" : "Today’s spaced-repetition queue"}</h1>
        <p className="learn-page__lede">
          {tr ? "SM-2 takvimi tekrar zamanı gelen kartları ve yeni kavramları seçer. Kendini değerlendirdiğinde bir sonraki tekrar tarihi güncellenir." : "The SM-2 scheduler picks concepts whose interval has elapsed, plus any brand-new cards you have not seen yet. After you grade yourself, the next review date is recomputed automatically."}
        </p>
        <div className="learn-page__actions">
          <Link href="/learn" className="learn-cta learn-cta--ghost">
            {tr ? "Kataloğa dön" : "Back to catalog"}
          </Link>
        </div>
      </header>
      <ReviewRunner dataset={learnDataset} />
    </div>
  );
}
