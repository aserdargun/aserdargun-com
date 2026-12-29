"use client";
import { useTurkish } from "../language";

import { useState } from "react";

import { useProgress } from "@/components/learn/progress-provider";

export function StatsPanel() {
  const tr = useTurkish();
  const { summary, ready, reset } = useProgress();
  const [confirmReset, setConfirmReset] = useState(false);

  if (!ready) {
    return <p className="learn-stats__loading">{tr ? "İlerlemen yükleniyor…" : "Loading your progress…"}</p>;
  }

  const accuracyPct = Math.round(summary.accuracy * 100);
  const reviewedPct =
    summary.totalConcepts > 0
      ? Math.round(((summary.reviewed) / summary.totalConcepts) * 100)
      : 0;

  return (
    <div className="learn-stats">
      <h2 className="learn-stats__title">{tr ? "Öğrenme yolculuğun" : "Your learning journey"}</h2>
      <p className="learn-stats__intro">
        {tr ? "İlerlemen tarayıcıda saklanır. Sıfırlama yalnızca bu cihazdaki ders kayıtlarını temizler." : "Progress lives in your browser. Resetting clears local data only."}
      </p>

      <div className="learn-stats__grid">
        <article className="learn-stats__cell">
          <h3>{tr ? "Tekrar edilen" : "Reviewed"}</h3>
          <p className="learn-stats__big">
            {summary.reviewed} <span>/ {summary.totalConcepts}</span>
          </p>
          <div className="learn-bar" aria-hidden="true">
            <div className="learn-bar__fill" style={{ width: `${reviewedPct}%` }} />
          </div>
          <p className="learn-stats__small">{tr ? "İncelenen kavramlar %" + reviewedPct : reviewedPct + "% of concepts touched"}</p>
        </article>

        <article className="learn-stats__cell">
          <h3>{tr ? "Sıradaki kartlar" : "Due now"}</h3>
          <p className="learn-stats__big">{summary.due}</p>
          <p className="learn-stats__small">
            {summary.newCount} {tr ? "yeni" : "brand new"} · {summary.learning} {tr ? "öğreniliyor" : "learning"} · {summary.mastered} {tr ? "öğrenildi" : "mastered"}
          </p>
        </article>

        <article className="learn-stats__cell">
          <h3>{tr ? "Doğru yanıt oranı" : "Quiz accuracy"}</h3>
          <p className="learn-stats__big">
            {accuracyPct}<span>%</span>
          </p>
          <p className="learn-stats__small">
            {summary.totalQuizCorrect} / {summary.totalQuizAnswered} {tr ? "yanıt" : "answers"}
          </p>
        </article>

        <article className="learn-stats__cell">
          <h3>{tr ? "Ortalama kolaylık" : "Average easiness"}</h3>
          <p className="learn-stats__big">{summary.averageEasiness.toFixed(2)}</p>
          <p className="learn-stats__small">{tr ? "Kartların SM-2 kolaylık katsayısı en az 1,3 olabilir." : "SM-2 easiness factor across cards (floor 1.3)."}</p>
        </article>
      </div>

      {confirmReset ? (
        <div role="group" aria-label={tr ? "İlerlemeyi sıfırlamayı onayla" : "Confirm progress reset"}>
          <p>{tr ? "Bu tarayıcıdaki tüm ders yanıtları ve tekrar tarihleri silinecek." : "This clears all quiz answers and review schedules in this browser."}</p>
          <button type="button" className="learn-stats__reset" onClick={() => { reset(); setConfirmReset(false); }}>
            {tr ? "Sıfırlamayı onayla" : "Confirm reset"}
          </button>{" "}
          <button type="button" className="learn-stats__reset" onClick={() => setConfirmReset(false)} autoFocus>
            {tr ? "İlerlememi koru" : "Keep my progress"}
          </button>
        </div>
      ) : (
        <button type="button" className="learn-stats__reset" onClick={() => setConfirmReset(true)}>
          {tr ? "Tüm ilerlemeyi sıfırla" : "Reset all progress"}
        </button>
      )}
    </div>
  );
}
