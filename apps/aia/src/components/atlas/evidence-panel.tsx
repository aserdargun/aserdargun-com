"use client";
import { useTurkish } from "../language";

import type { ComparisonEntry, ComparisonRow } from "@/lib/comparison";

function displayDate(value: string, tr: boolean): string {
  return new Intl.DateTimeFormat(tr ? "tr" : "en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

function EntryEvidence({
  vendorName,
  entry,
  sources,
}: {
  vendorName: string;
  entry: ComparisonEntry;
  sources: ComparisonRow["leftSources"];
}) {
  const tr = useTurkish();
  return (
    <section className="evidence-column" aria-labelledby={`${entry.id}-evidence-title`}>
      <h2 id={`${entry.id}-evidence-title`}>{vendorName} {tr ? "kaynakları" : "evidence"}</h2>
      {entry.productNames.length > 0 ? (
        <p className="evidence-products">
          <strong>{tr ? "Ürünler" : "Products"}</strong> {entry.productNames.join(", ")}
        </p>
      ) : null}
      {tr && <small>Özgün açıklama · EN</small>}
      {entry.details.length > 0 ? (
        <ul>
          {entry.details.map((detail) => (
            <li lang="en" key={detail}>{detail}</li>
          ))}
        </ul>
      ) : (
        <p lang="en">{entry.summary}</p>
      )}
      {entry.verifiedAt ? (
        <p className="verified-date">
          {entry.availability === "unknown" ? (tr ? "Önceki kayıt " : "Prior record date ") : (tr ? "Son kontrol " : "Last source check ")}
          <time dateTime={entry.verifiedAt}>{displayDate(entry.verifiedAt, tr)}</time>
        </p>
      ) : (
        <p className="verified-date">{tr ? "Doğrulama tarihi yok" : tr ? "Doğrulama tarihi yok" : "No verification date documented"}</p>
      )}
      {sources.length > 0 ? (
        <ul className="source-list">
          {sources.map((source) => (
            <li key={source.id}>
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`Official source: ${source.title} — ${source.publisher}`}
              >
                <span>{source.title}</span>
                <small>{source.publisher} · {tr ? "Resmî kaynak" : "Official source"}</small>
              </a>
              {source.note ? <p>{source.note}</p> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="source-missing">{tr ? "İncelenmiş resmî kaynak bulunamadı." : "No reviewed official source documented."}</p>
      )}
    </section>
  );
}

export function EvidencePanel({ row }: { row: ComparisonRow }) {
  const tr = useTurkish();
  const leftVendorName = row.leftSources[0]?.publisher ?? row.leftVendorId;
  const rightVendorName = row.rightSources[0]?.publisher ?? row.rightVendorId;

  return (
    <div className="evidence-panel">
      <EntryEvidence
        vendorName={leftVendorName}
        entry={row.leftEntry}
        sources={row.leftSources}
      />
      <EntryEvidence
        vendorName={rightVendorName}
        entry={row.rightEntry}
        sources={row.rightSources}
      />
      <section className="evidence-assessment">
        <h2>{tr ? "Değerlendirme gerekçesi" : "Assessment rationale"}</h2>
        <p lang="en">{row.assessment.summary}</p>
      </section>
    </div>
  );
}
