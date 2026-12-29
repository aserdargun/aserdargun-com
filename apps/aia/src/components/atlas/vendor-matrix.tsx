"use client";
import { useTurkish } from "../language";


import { useState, type CSSProperties } from "react";
import type { Vendor } from "@/data/schema";
import {
  buildMatrixOverallScore,
  type VendorMatrixRow,
  type VendorMatrixCell,
} from "@/lib/comparison";
import { StatusBadge } from "@/components/atlas/status-badge";

function vendorStyle(vendor: Vendor): CSSProperties {
  return { "--vendor-color": vendor.accent } as CSSProperties;
}

function scoreTier(score: number): string {
  if (score >= 10) return "high";
  if (score >= 5) return "mid";
  return "low";
}

function MatrixEvidence({ cell }: { cell: VendorMatrixCell }) {
  const tr = useTurkish();
  const [open, setOpen] = useState(false);
  return (
    <details
      className="matrix-evidence"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>{tr ? "Kaynaklar ·" : "Evidence for"} {cell.vendor.name}</summary>
      {open && (
        <>
          <p lang="en">{cell.entry.summary}</p>
          <p>
            {cell.entry.verifiedAt ? (
              <>{tr ? "Kontrol" : "Verified"} <time dateTime={cell.entry.verifiedAt}>{cell.entry.verifiedAt}</time></>
            ) : tr ? "Doğrulama tarihi yok" : "No verification date documented"}
          </p>
          {cell.sources.length ? (
            <ul>
              {cell.sources.map((source) => (
                <li key={source.id}>
                  <a href={source.url} target="_blank" rel="noreferrer">{source.title}</a>
                </li>
              ))}
            </ul>
          ) : <p>{tr ? "İncelenmiş resmî kaynak bulunamadı." : "No reviewed official source documented."}</p>}
        </>
      )}
    </details>
  );
}

export function VendorMatrix({
  rows,
  vendors,
}: {
  rows: readonly VendorMatrixRow[];
  vendors: readonly Vendor[];
}) {
  const tr = useTurkish();
  const overallScore = buildMatrixOverallScore(rows);

  return (
    <div className="vendor-matrix">
      <div className="table-summary">
        <strong>
          {rows.length} {tr ? "özellik gösteriliyor" : rows.length === 1 ? "capability shown" : "capabilities shown"}
        </strong>
        <span>
          {vendors.length} {tr ? "sağlayıcı · Ortalama" : "vendors · Overall score"} {overallScore.toFixed(1)}/10
        </span>
      </div>
      <details className="matrix-methodology">
        <summary>{tr ? "Erişim puanları nasıl okunur?" : "How to read availability scores"}</summary>
        <p>{tr ? "Var 10, sınırlı 5, diğer durumlar 0 puan getirir. Ortalama görünür hücreleri kapsar. Puan yalnızca erişimi gösterir. Kayıt eksikse 0 puanın anlamı belirsizdir." : <>Available = 10; limited = 5; not available, not documented, or unknown = 0.
          The overall score averages the visible cells. These are availability indicators, not quality benchmarks.
          A zero with missing evidence does not establish that a capability is unavailable.</>}</p>
      </details>
      <div className="table-scroll">
        <table
          className="vendor-matrix-table"
          aria-label={tr ? "Tüm sağlayıcıların özellik tablosu" : "All vendors capability matrix"}
        >
          <caption>
            Availability score out of 10 for every capability across all{" "}
            {vendors.length} vendors
          </caption>
          <thead>
            <tr>
              <th className="capability-heading" scope="col">
                {tr ? "Özellik" : "Capability"}
              </th>
              {vendors.map((vendor) => (
                <th
                  className="vendor-heading"
                  scope="col"
                  style={vendorStyle(vendor)}
                  key={vendor.id}
                >
                  <span>{vendor.name}</span>
                  <small>{vendor.shortName}</small>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.capability.id}>
                <th className="capability-cell" scope="row">
                  <span>{row.category.shortName}</span>
                  <strong>{row.capability.name}</strong>
                </th>
                {row.cells.map((cell) => (
                  <td
                    className="vendor-matrix-cell"
                    style={vendorStyle(cell.vendor)}
                    key={cell.vendor.id}
                  >
                    <span
                      className={
                        "vendor-matrix-cell__score vendor-matrix-cell__score--" +
                        scoreTier(cell.score)
                      }
                    >
                      {cell.score}/10
                    </span>
                    <StatusBadge kind="availability" value={cell.entry.availability} />
                    <strong lang="en">{cell.entry.title}</strong>
                    <MatrixEvidence cell={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
