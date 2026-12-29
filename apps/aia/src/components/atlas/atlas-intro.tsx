"use client";
import { useState } from "react";
import { useTurkish } from "../language";
import { FirstComparison } from "./first-comparison";

import type { AtlasDataset } from "@/data/schema";

function mostRecentDate(dataset: AtlasDataset): string {
  const dates = [
    ...dataset.vendorEntries.map(({ verifiedAt }) => verifiedAt),
    ...dataset.models.map(({ verifiedAt }) => verifiedAt),
    ...dataset.plans.map(({ verifiedAt }) => verifiedAt),
  ];

  return dates.reduce((latest, date) => (date > latest ? date : latest), "");
}

function displayDate(value: string, tr: boolean): string {
  return new Intl.DateTimeFormat(tr ? "tr" : "en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

export function AtlasIntro({ dataset }: { dataset: AtlasDataset }) {
  const tr = useTurkish();
  const latestVerification = mostRecentDate(dataset);
  const [showStats, setShowStats] = useState(false);

  return (
    <section className="atlas-intro" aria-labelledby="atlas-title">
      <div className="atlas-intro__copy">
        <p className="atlas-intro__kicker">{tr ? "Özellik rehberi" : "Capability explorer"}</p>
        <h1 id="atlas-title">{tr ? "Yapay zekâ araçlarını karşılaştır." : "Compare the ecosystems."}</h1>
        <button className="aia-stats-toggle" type="button" aria-expanded={showStats} aria-controls="aia-coverage" onClick={() => setShowStats(!showStats)}>{dataset.vendors.length} {tr ? "sağlayıcı" : "vendors"} · {dataset.capabilities.length} {tr ? "özellik" : "capabilities"} · {tr ? "Kapsam ve tarih" : "Scope and dates"} {showStats ? "−" : "+"}</button>
        <div id="aia-coverage" className={showStats ? "aia-stats-expanded" : "aia-stats"}>
          <p>
          {tr ? "Bir görev seç, iki sağlayıcının hangi özellikleri sunduğunu ve kaynağın ne zaman doğrulandığını incele." : "Evidence-backed product and developer capabilities, verified against official sources."}
        </p>
        <dl className="atlas-coverage" aria-label={tr ? "Atlasın kapsamı" : "Atlas coverage statistics"}>
          <div>
            <dt>{tr ? "Sağlayıcı" : "Vendors"}</dt>
            <dd>{dataset.vendors.length}</dd>
          </div>
          <div>
            <dt>{tr ? "Özellik" : "Capabilities"}</dt>
            <dd>{dataset.capabilities.length}</dd>
          </div>
          <div>
            <dt>{tr ? "Kategori" : "Categories"}</dt>
            <dd>{dataset.categories.length}</dd>
          </div>
          <div>
            <dt>{tr ? "Resmî kaynak" : "Official sources"}</dt>
            <dd>{dataset.sources.length}</dd>
          </div>
          <div>
            <dt>{tr ? "Son kaynak kontrolü" : "Evidence snapshot"}</dt>
            <dd>
              <time dateTime={latestVerification}>
                {displayDate(latestVerification, tr)}
              </time>
            </dd>
          </div>
        </dl>
        <p className="atlas-intro__note">
          {tr ? "Tarih son kaynak kontrolünü gösterir. Bazı kayıtlar daha eski olabilir. Özgün sağlayıcı kayıtları İngilizcedir." : "Verification dates record source checks, not release dates. Snapshot: latest individual check; other records may be older."}
        </p>
        </div>
      </div>
      <FirstComparison />
    </section>
  );
}
