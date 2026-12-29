"use client";
import { useTurkish } from "../language";
import { availabilityTr } from "@/lib/atlas-tr";
import { comparisonTr } from "@/lib/atlas-tr";

import type { CSSProperties, ReactNode } from "react";
import type {
  Category,
  Model,
  Plan,
  Source,
  Vendor,
} from "@/data/schema";
import { availabilityValues } from "@/data/schema";
import {
  buildVendorSummary,
  type ComparisonRow,
} from "@/lib/comparison";
import {
  availabilityLabels,
  comparisonStatusLabels,
} from "@/lib/labels";

type VendorComparisonProps = {
  rows: readonly ComparisonRow[];
  leftVendor: Vendor;
  rightVendor: Vendor;
  categories: readonly Category[];
  models: readonly Model[];
  plans: readonly Plan[];
  sources: readonly Source[];
};

type SourceLinkedRecord = Model | Plan;

function vendorStyle(vendor: Vendor): CSSProperties {
  return { "--vendor-color": vendor.accent } as CSSProperties;
}

function SourceLinks({
  record,
  sourceById,
}: {
  record: SourceLinkedRecord;
  sourceById: ReadonlyMap<string, Source>;
}) {
  const linkedSources = record.sourceIds.flatMap((sourceId) => {
    const source = sourceById.get(sourceId);
    return source ? [source] : [];
  });

  return (
    <span className="vendor-record__sources">
      {linkedSources.map((source) => (
        <a
          href={source.url}
          key={source.id}
          target="_blank"
          rel="noreferrer"
          aria-label={`Official source for ${record.name}: ${source.title}`}
        >
          {source.title}
        </a>
      ))}
    </span>
  );
}

function RecordList({
  records,
  sourceById,
  renderMeta,
}: {
  records: readonly SourceLinkedRecord[];
  sourceById: ReadonlyMap<string, Source>;
  renderMeta: (record: SourceLinkedRecord) => ReactNode;
}) {
  const tr = useTurkish();
  return (
    <ul className="vendor-record-list">
      {records.map((record) => (
        <li key={record.id}>
          <strong>{record.name}</strong>
          <span>{renderMeta(record)}</span>
          {"lifecycle" in record ? <small>{tr ? "Model durumu" : "Model status"} · {record.lifecycle}</small> : null}
          {"pricingNote" in record && record.pricingNote ? <p>{record.pricingNote}</p> : null}
          {"billingNote" in record && record.billingNote ? <p>{record.billingNote}</p> : null}
          <small>{tr ? "Kontrol tarihi" : "Evidence checked"} <time dateTime={record.verifiedAt}>{record.verifiedAt}</time></small>
          <SourceLinks record={record} sourceById={sourceById} />
        </li>
      ))}
    </ul>
  );
}

function ComparisonGroup({
  id,
  title,
  rows,
}: {
  id: string;
  title: string;
  rows: readonly ComparisonRow[];
}) {
  const tr = useTurkish();
  return (
    <section className="comparison-group" aria-labelledby={id}>
      <div className="comparison-group__heading">
        <h3 id={id}>{title}</h3>
        <span>{rows.length}</span>
      </div>
      {rows.length > 0 ? (
        <ul>
          {rows.map((row) => (
            <li key={row.capability.id}>
              <strong>{row.capability.name}</strong>
              {tr ? <details className="source-copy"><summary>Gerekçe · EN</summary><p lang="en">{row.assessment.summary}</p></details> : <p>{row.assessment.summary}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="comparison-group__empty">
          {tr ? "Filtrelerle eşleşen özellik yok." : "No matching capabilities in the active filters."}
        </p>
      )}
    </section>
  );
}

function CoverageBreakdown({
  vendor,
  summary,
}: {
  vendor: Vendor;
  summary: ReturnType<typeof buildVendorSummary>;
}) {
  const tr = useTurkish();
  const accessibleSummary = availabilityValues
    .map((availability) => (
      `${(tr ? availabilityTr : availabilityLabels)[availability]} ${summary.availability[availability]}`
    ))
    .join(", ");

  return (
    <div
      className="coverage-breakdown"
      role="cell"
      aria-label={`${vendor.name}: ${accessibleSummary}`}
    >
      <span className="coverage-breakdown__vendor">{vendor.name}</span>
      {availabilityValues.map((availability) => (
        <span key={availability}>
          <small>{(tr ? availabilityTr : availabilityLabels)[availability]}</small>
          <strong>{summary.availability[availability]}</strong>
        </span>
      ))}
    </div>
  );
}

export function VendorComparison({
  rows,
  leftVendor,
  rightVendor,
  categories,
  models,
  plans,
  sources,
}: VendorComparisonProps) {
  const tr = useTurkish();
  const leftSummary = buildVendorSummary(rows, leftVendor.id);
  const rightSummary = buildVendorSummary(rows, rightVendor.id);
  const sourceById = new Map(sources.map((source) => [source.id, source]));
  const selectedVendorIds = new Set([leftVendor.id, rightVendor.id]);
  const filteredModels = models.filter((model) => selectedVendorIds.has(model.vendorId));
  const filteredPlans = plans.filter((plan) => selectedVendorIds.has(plan.vendorId));
  const categoryCoverage = categories.flatMap((category) => {
    const categoryRows = rows.filter((row) => row.category.id === category.id);
    if (categoryRows.length === 0) return [];

    return [{
      category,
      left: buildVendorSummary(categoryRows, leftVendor.id),
      right: buildVendorSummary(categoryRows, rightVendor.id),
    }];
  });
  const parityRows = rows.filter((row) => row.assessment.status === "strong-parity");
  const partialParityRows = rows.filter(
    (row) => row.assessment.status === "partial-parity",
  );
  const differentApproachRows = rows.filter(
    (row) => row.assessment.status === "different-approach",
  );
  const vendorSpecificRows = rows.filter(
    (row) => row.assessment.status === "vendor-specific",
  );
  const insufficientEvidenceRows = rows.filter(
    (row) => row.assessment.status === "insufficient-evidence",
  );

  return (
    <article className="vendor-comparison" aria-labelledby="vendor-comparison-title">
      <header className="vendor-comparison__header">
        <div>
          <h2 id="vendor-comparison-title">
            {leftVendor.name} {tr ? "ve" : "and"} {rightVendor.name} {tr ? "karşılaştırması" : "vendor comparison"}
          </h2>
          <p>
            {tr ? "Seçilen özelliklerin kapsama oranını incele. Kalite sıralaması yapılmaz." : "Factual coverage across the active filters, without a ranking or an aggregate quality measure."}
          </p>
        </div>
        <strong>{rows.length} {tr ? "özellik" : "filtered capabilities"}</strong>
      </header>

      <section
        className="vendor-section vendor-section--coverage"
        aria-labelledby="category-coverage-title"
      >
        <div className="vendor-section__heading">
          <h2 id="category-coverage-title">{tr ? "Kategori kapsamı" : "Category coverage"}</h2>
          <p>{tr ? "Seçili özelliklerin beş erişim durumuna göre dağılımı." : "Five-state availability breakdown for matching capabilities."}</p>
        </div>
        <div className="coverage-table" role="table" aria-label={tr ? "Kategori kapsamı" : "Category coverage"}>
          <div className="coverage-table__head" role="row">
            <span role="columnheader">{tr ? "Kategori" : "Category"}</span>
            <span role="columnheader" style={vendorStyle(leftVendor)}>
              {leftVendor.name}
            </span>
            <span role="columnheader" style={vendorStyle(rightVendor)}>
              {rightVendor.name}
            </span>
          </div>
          {categoryCoverage.map(({ category, left, right }) => (
            <div className="coverage-table__row" role="row" key={category.id}>
              <strong role="cell">{category.name}</strong>
              <CoverageBreakdown vendor={leftVendor} summary={left} />
              <CoverageBreakdown vendor={rightVendor} summary={right} />
            </div>
          ))}
        </div>
      </section>

      <section className="vendor-section" aria-labelledby="availability-title">
        <div className="vendor-section__heading">
          <h2 id="availability-title">{tr ? "Erişim toplamları" : "Availability totals"}</h2>
          <p>{tr ? "Aynı filtrelerde kaydedilen durumlar." : "Documented states for the same filtered capability set."}</p>
        </div>
        <div className="vendor-summary-columns">
          {[
            { vendor: leftVendor, summary: leftSummary },
            { vendor: rightVendor, summary: rightSummary },
          ].map(({ vendor, summary }) => (
            <section className="vendor-summary" style={vendorStyle(vendor)} key={vendor.id}>
              <h3>{vendor.name}</h3>
              <dl>
                {availabilityValues.map((availability) => (
                  <div key={availability}>
                    <dt>{(tr ? availabilityTr : availabilityLabels)[availability]}</dt>
                    <dd>{summary.availability[availability]}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </section>

      <section className="vendor-section vendor-section--records" aria-labelledby="records-title">
        <div className="vendor-section__heading">
          <h2 id="records-title">{tr ? "Modeller ve planlar" : "Models and plans"}</h2>
          <p>{tr ? "İşaretli geçmiş kayıtlar da listelenir. Güncel koşulları kaynaktan kontrol et." : "Reviewed models and plans, including explicitly marked historical records. Check current terms at the source."}</p>
        </div>
        <div className="vendor-record-columns">
          <section aria-labelledby="models-title">
            <h3 id="models-title">{tr ? "Modeller" : "Models"}</h3>
            <RecordList
              records={filteredModels}
              sourceById={sourceById}
              renderMeta={(record) => "positioning" in record ? record.positioning : record.audience}
            />
          </section>
          <section aria-labelledby="plans-title">
            <h3 id="plans-title">{tr ? "Planlar" : "Plans"}</h3>
            <RecordList
              records={filteredPlans}
              sourceById={sourceById}
              renderMeta={(record) => "priceDisplay" in record ? record.priceDisplay : record.positioning}
            />
          </section>
        </div>
      </section>

      <section className="vendor-section" aria-labelledby="comparison-groups-title">
        <div className="vendor-section__heading">
          <h2 id="comparison-groups-title">{tr ? "Karşılaştırma grupları" : "Comparison groups"}</h2>
          <p>{tr ? "Seçilen kaynaklara dayanan editoryal değerlendirmeler." : "Editorial assessments supported by the filtered evidence."}</p>
        </div>
        <div className="comparison-groups">
          <ComparisonGroup
            id="strong-parity-title"
            title={(tr ? comparisonTr : comparisonStatusLabels)["strong-parity"]}
            rows={parityRows}
          />
          <ComparisonGroup
            id="partial-parity-title"
            title={(tr ? comparisonTr : comparisonStatusLabels)["partial-parity"]}
            rows={partialParityRows}
          />
          <ComparisonGroup
            id="different-approaches-title"
            title={tr ? "Farklı yaklaşımlar" : "Different approaches"}
            rows={differentApproachRows}
          />
          <ComparisonGroup
            id="vendor-specific-title"
            title="Vendor-specific capabilities"
            rows={vendorSpecificRows}
          />
          {insufficientEvidenceRows.length > 0 ? (
            <ComparisonGroup
              id="insufficient-evidence-title"
              title={(tr ? comparisonTr : comparisonStatusLabels)["insufficient-evidence"]}
              rows={insufficientEvidenceRows}
            />
          ) : null}
        </div>
      </section>
    </article>
  );
}
