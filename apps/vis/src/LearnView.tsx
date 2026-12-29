import { useCallback, useMemo, useState } from 'react';
import { CARDS, NEW_CARDS_PER_SESSION, buildQueue, grade, initialCardProgress, toIsoDay } from './content/flashcards.ts';
import type { Card } from './content/flashcards.ts';
import { measureLink } from './content/laboratory-link.ts';
import { conceptById } from './content/library.ts';
import { t, type Lang } from './content/i18n.ts';
import { recordReview, useProgress, useResetProgress } from './learning/progress.ts';

/**
 * The review surface.
 *
 * A card is graded by the reader, never scored by the application. There is no
 * correctness claim anywhere in this file, because the one number this surface
 * reports is the reader's own review history — nothing here could be mistaken
 * for a measurement, and nothing here is one.
 */
export function LearnView({ lang }: { lang: Lang }) {
  const progress = useProgress();
  const reset = useResetProgress();
  const [revealed, setRevealed] = useState(false);
  const [session, setSession] = useState(0);
  const [newServed, setNewServed] = useState(0);

  const now = useMemo(() => new Date(), [session]);
  const queue = useMemo(() => buildQueue(CARDS, progress.cards, now), [progress.cards, now]);
  // One ordered list: what is due first, then the day's new cards.
  const queued = useMemo(() => [...queue.due, ...queue.fresh], [queue]);
  // An answered card leaves the queue — it is due tomorrow, not today — so the
  // next unanswered card moves into its place. The pointer therefore stays at
  // the head: stepping it used to land two places further into the list, which
  // skipped every second card and pushed the skipped ones to another day.
  const current: Card | undefined = queued[0];
  // A card with no record is a card the reader has never met.
  const isNew = current ? !progress.cards[current.id] : false;
  // The session stops offering new cards once the day's quota is used, which is
  // what the empty state promises: the rest open tomorrow.
  const quotaUsed = newServed >= NEW_CARDS_PER_SESSION;

  // A new calendar day starts a new quota.
  const day = toIsoDay(now);
  const [servedDay, setServedDay] = useState(day);
  if (servedDay !== day) {
    setServedDay(day);
    setNewServed(0);
  }

  const answer = useCallback(
    (quality: number) => {
      if (!current) return;
      const prev = progress.cards[current.id] ?? initialCardProgress(now);
      const { next } = grade(prev, quality, now);
      recordReview(current.id, next, now);
      setRevealed(false);
      if (isNew) setNewServed((n) => n + 1);
      setSession((s) => s + 1);
    },
    [current, isNew, progress.cards, now],
  );

  const reviewed = Object.keys(progress.cards).length;

  return (
    <div className="kb learn" data-testid="learn-view">
      <section className="panel kb-intro">
        <h2>{t('learn', lang)}</h2>
        <p className="kb-lede">{t('learnNote', lang)}</p>
        <p className="kb-counts" data-testid="learn-counts">
          <b>{reviewed}</b> / {CARDS.length} {lang === 'tr' ? 'kart gözden geçirildi' : 'cards reviewed'} ·{' '}
          <b>{queue.due.length}</b> {lang === 'tr' ? 'tekrar zamanı' : 'due'} ·{' '}
          <b>{queue.fresh.length}</b> {lang === 'tr' ? 'yeni' : 'new'} ·{' '}
          {lang === 'tr' ? 'seri' : 'streak'} <b>{progress.streak.current}</b>
        </p>
      </section>

      {current && !quotaUsed ? (
        <section className="panel learn-card" data-testid="learn-card">
          <p className="learn-layer">{current.layer}</p>
          <h3 data-testid="learn-prompt">{current.prompt[lang]}</h3>
          {revealed ? (
            <>
              <p className="learn-answer" data-testid="learn-answer">
                {current.answer[lang]}
              </p>
              <div className="learn-grades" data-testid="learn-grades">
                {[0, 1, 2, 3, 4, 5].map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="chip"
                    onClick={() => answer(q)}
                    data-testid={`learn-grade-${q}`}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <a
                className="kb-measure"
                href={measureLink(conceptById(current.conceptId).measures, lang)}
                target="_blank"
                rel="noreferrer"
                data-testid="learn-measure"
              >
                {t('measureIt', lang)} · {t('laboratoryLink', lang)}
              </a>
            </>
          ) : (
            <button
              type="button"
              className="primary"
              onClick={() => setRevealed(true)}
              data-testid="learn-reveal"
            >
              {t('reveal', lang)}
            </button>
          )}
        </section>
      ) : (
        <section className="panel" data-testid="learn-empty">
          <p>{t('learnDone', lang)}</p>
        </section>
      )}

      <section className="panel learn-reset">
        <p className="kb-lede">{t('learnLocal', lang)}</p>
        <button type="button" className="chip" onClick={reset} data-testid="learn-reset">
          {t('learnReset', lang)}
        </button>
      </section>
    </div>
  );
}

