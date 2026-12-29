"use client";
import { useTurkish } from "../language";

import type { ComparisonRow as ComparisonRowModel } from "@/lib/comparison";
import { EvidencePanel } from "@/components/atlas/evidence-panel";
import { StatusBadge } from "@/components/atlas/status-badge";

function EntryCell({
  entry,
  vendorId,
  vendorName,
}: {
  entry: ComparisonRowModel["leftEntry"];
  vendorId: string;
  vendorName: string;
}) {
  const tr = useTurkish();
  return (
    <td className={`vendor-cell vendor-cell--${vendorId}`}>
      <span className="comparison-cell-label" aria-hidden="true">
        {vendorName}
      </span>
      <StatusBadge kind="availability" value={entry.availability} />
      {tr ? <>
        <strong>{entry.productNames.join(", ") || vendorName}</strong>
        <details className="source-copy"><summary>Özgün kayıt · EN</summary>
          <strong lang="en">{entry.title}</strong><p lang="en">{entry.summary}</p>
        </details>
      </> : <><strong>{entry.title}</strong><p lang="en">{entry.summary}</p></>}
    </td>
  );
}

export function ComparisonRow({
  row,
  leftVendorName,
  rightVendorName,
  expanded,
  onToggle,
}: {
  row: ComparisonRowModel;
  leftVendorName: string;
  rightVendorName: string;
  expanded: boolean;
  onToggle: (rowId: string) => void;
}) {
  const tr = useTurkish();
  const evidenceId = `evidence-${row.capability.id}`;
  const verifiedDates = [row.leftEntry.verifiedAt, row.rightEntry.verifiedAt].filter(
    (value): value is string => value !== null,
  );
  const mostRecentVerification = verifiedDates.reduce(
    (latest, value) => (value > latest ? value : latest),
    "",
  );

  return (
    <>
      <tr className="comparison-row">
        <th className="capability-cell" scope="row">
          <span>{row.category.shortName}</span>
          <strong>{row.capability.name}</strong>
          <p>{row.capability.description}</p>
        </th>
        <EntryCell
          entry={row.leftEntry}
          vendorId={row.leftVendorId}
          vendorName={leftVendorName}
        />
        <EntryCell
          entry={row.rightEntry}
          vendorId={row.rightVendorId}
          vendorName={rightVendorName}
        />
        <td className="assessment-cell">
          <span className="comparison-cell-label" aria-hidden="true">
            {tr ? "Değerlendirme" : "Assessment"}
          </span>
          <StatusBadge kind="assessment" value={row.assessment.status} />
          {tr ? <details className="source-copy"><summary>Gerekçe · EN</summary><p lang="en">{row.assessment.summary}</p></details> : <p>{row.assessment.summary}</p>}
        </td>
        <td className="verification-cell">
          <span className="comparison-cell-label" aria-hidden="true">
            {tr ? "Kanıt" : "Evidence"}
          </span>
          {mostRecentVerification ? (
            <span>
              {tr ? "Son kontrol " : "Checked through "}
              <time dateTime={mostRecentVerification}>{mostRecentVerification}</time>
            </span>
          ) : (
            <span>{tr ? "Doğrulanmış kaynak yok" : "No verified source"}</span>
          )}
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={evidenceId}
            onClick={() => onToggle(row.capability.id)}
          >
            {tr ? (expanded ? "Kaynakları gizle" : "Kaynakları aç") + " · " : (expanded ? "Hide" : "Show") + " evidence for "}{row.capability.name}
          </button>
        </td>
      </tr>
      {expanded ? (
        <tr className="evidence-row" id={evidenceId}>
          <td colSpan={5}>
            <EvidencePanel row={row} />
          </td>
        </tr>
      ) : null}
    </>
  );
}
