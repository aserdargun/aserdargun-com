"use client";
import { useTurkish } from "../language";
import { availabilityTr } from "@/lib/atlas-tr";
import { comparisonTr } from "@/lib/atlas-tr";
import { viewsTr } from "@/lib/atlas-tr";
import { localizedAtlas } from "@/lib/atlas-tr";


import {
  useDeferredValue,
  useMemo,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { CategoryRail } from "@/components/atlas/category-rail";
import { ComparisonTable } from "@/components/atlas/comparison-table";
import { EmptyState } from "@/components/atlas/empty-state";
import {
  FilterGroups,
  FilterToolbar,
} from "@/components/atlas/filter-toolbar";
import { MobileFilterSheet } from "@/components/atlas/mobile-filter-sheet";
import { VendorComparison } from "@/components/atlas/vendor-comparison";
import { VendorMatrix } from "@/components/atlas/vendor-matrix";
import type {
  AtlasDataset,
  Availability,
  ComparisonStatus,
} from "@/data/schema";
import {
  buildCategoryCounts,
  buildComparisonRows,
  buildVendorMatrix,
  filterComparisonRows,
  filterVendorMatrix,
} from "@/lib/comparison";
import type { Freshness } from "@/lib/freshness";
import {
  downloadFile,
  toCsv,
  toExcelXml,
  type ExportTable,
} from "@/lib/export";
import {
  atlasViewLabels,
  availabilityLabels,
  comparisonStatusLabels,
} from "@/lib/labels";
import {
  defaultAtlasState,
  parseUrlState,
  serializeUrlState,
  type AtlasState,
} from "@/lib/url-state";

function toggleValue<Value extends string>(
  values: readonly Value[],
  value: Value,
): Value[] {
  return values.includes(value)
    ? values.filter((candidate) => candidate !== value)
    : [...values, value];
}

function copyAtlasState(state: Readonly<AtlasState>): AtlasState {
  return {
    ...state,
    availability: [...state.availability],
    statuses: [...state.statuses],
    freshness: [...state.freshness],
  };
}

type AtlasStateStore = {
  subscribe(listener: () => void): () => void;
  getSnapshot(): AtlasState;
  getServerSnapshot(): AtlasState;
  getState(): AtlasState;
  setState(nextState: AtlasState): void;
};

function createAtlasStateStore(dataset: AtlasDataset): AtlasStateStore {
  const serverSnapshot = copyAtlasState(defaultAtlasState);
  let state =
    typeof window === "undefined"
      ? serverSnapshot
      : parseUrlState(new URLSearchParams(window.location.search), dataset);
  const listeners = new Set<() => void>();

  return {
    subscribe(listener) {
      listeners.add(listener);
      const handlePopState = () => {
        state = parseUrlState(new URLSearchParams(window.location.search), dataset);
        listener();
      };
      window.addEventListener("popstate", handlePopState);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("popstate", handlePopState);
      };
    },
    getSnapshot() {
      return state;
    },
    getServerSnapshot() {
      return serverSnapshot;
    },
    getState() {
      return state;
    },
    setState(nextState) {
      state = nextState;
      for (const listener of listeners) {
        listener();
      }
    },
  };
}

export function ResearchConsole({ dataset: original }: { dataset: AtlasDataset }) {
  const tr = useTurkish();
  const dataset = useMemo(() => localizedAtlas(original, tr), [original, tr]);
  const router = useRouter();
  const [stateStore] = useState(() => createAtlasStateStore(dataset));
  const state = useSyncExternalStore(
    stateStore.subscribe,
    stateStore.getSnapshot,
    stateStore.getServerSnapshot,
  );
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const {
    query,
    categoryId,
    leftVendorId,
    rightVendorId,
    availability,
    statuses,
    freshness,
    view,
  } = state;
  const deferredQuery = useDeferredValue(query);

  const vendorById = useMemo(
    () => new Map(dataset.vendors.map((vendor) => [vendor.id, vendor])),
    [dataset.vendors],
  );
  const allRows = useMemo(
    () => buildComparisonRows(dataset, leftVendorId, rightVendorId),
    [dataset, leftVendorId, rightVendorId],
  );
  const filterState = useMemo(
    () => ({
      query: deferredQuery,
      categoryId,
      availability,
      statuses,
      freshness,
    }),
    [deferredQuery, categoryId, availability, statuses, freshness],
  );
  const visibleRows = useMemo(
    () => filterComparisonRows(allRows, filterState),
    [allRows, filterState],
  );
  const pairCategoryCounts = useMemo(
    () => buildCategoryCounts(allRows, filterState),
    [allRows, filterState],
  );
  const categoryById = useMemo(
    () => new Map(dataset.categories.map((category) => [category.id, category])),
    [dataset.categories],
  );
  const allMatrixRows = useMemo(() => buildVendorMatrix(dataset), [dataset]);
  const matrixRows = useMemo(
    () => filterVendorMatrix(allMatrixRows, filterState),
    [allMatrixRows, filterState],
  );

  const categoryCounts = useMemo(() => {
    if (view !== "all-vendors") return pairCategoryCounts;
    const counts = new Map<string, number>();
    for (const row of filterVendorMatrix(allMatrixRows, { ...filterState, categoryId: null })) {
      counts.set(row.category.id, (counts.get(row.category.id) ?? 0) + 1);
    }
    return counts;
  }, [view, pairCategoryCounts, allMatrixRows, filterState]);
  const allCategoryCount = Array.from(categoryCounts.values()).reduce((total, count) => total + count, 0);

  function writeUrl(state: AtlasState) {
    const params = serializeUrlState(state);
    const language = new URLSearchParams(window.location.search).get("lang");
    if (language === "tr" || language === "en") params.set("lang", language);
    const suffix = params.toString();
    router.replace(suffix ? `/?${suffix}` : "/", { scroll: false });
  }

  function commitState(nextState: AtlasState, urgent = false) {
    setExpandedRowId(null);
    writeUrl(nextState);

    if (urgent) {
      stateStore.setState(nextState);
      return;
    }

    startTransition(() => stateStore.setState(nextState));
  }

  function applyFilter(update: (current: AtlasState) => AtlasState) {
    commitState(update(stateStore.getState()));
  }

  function handleQueryChange(nextQuery: string) {
    const limitedQuery = nextQuery.slice(0, 120);
    commitState({ ...stateStore.getState(), query: limitedQuery }, true);
  }

  function handleVendorChange(side: "left" | "right", vendorId: string) {
    if (!vendorById.has(vendorId)) return;
    const current = stateStore.getState();
    if (side === "left" && vendorId !== current.rightVendorId) {
      applyFilter((latest) => ({ ...latest, leftVendorId: vendorId }));
    }
    if (side === "right" && vendorId !== current.leftVendorId) {
      applyFilter((latest) => ({ ...latest, rightVendorId: vendorId }));
    }
  }

  function swapVendors() {
    applyFilter((current) => ({
      ...current,
      leftVendorId: current.rightVendorId,
      rightVendorId: current.leftVendorId,
    }));
  }

  function resetFilters() {
    commitState({
      ...copyAtlasState(defaultAtlasState),
      view: stateStore.getState().view,
    });
  }

  const leftVendor = vendorById.get(leftVendorId);
  const rightVendor = vendorById.get(rightVendorId);
  if (!leftVendor || !rightVendor) {
    return null;
  }

  const isFiltered =
    query !== defaultAtlasState.query ||
    categoryId !== defaultAtlasState.categoryId ||
    leftVendorId !== defaultAtlasState.leftVendorId ||
    rightVendorId !== defaultAtlasState.rightVendorId ||
    availability.length > 0 ||
    (view !== "all-vendors" && statuses.length > 0) ||
    freshness.length > 0;
  const constraints = [
    query ? `${tr ? "arama “" : "search “"}${query}”` : null,
    categoryId ? `${tr ? "kategori " : "category "}${categoryById.get(categoryId)?.name ?? categoryId}` : null,
    availability.length ? `${availability.length} ${tr ? "erişim filtresi" : "availability filter(s)"}` : null,
    view !== "all-vendors" && statuses.length ? `${statuses.length} ${tr ? "karşılaştırma filtresi" : "comparison status filter(s)"}` : null,
    freshness.length ? `${freshness.length} ${tr ? "güncellik filtresi" : "freshness filter(s)"}` : null,
  ].filter((value): value is string => value !== null);

  const resultCount = view === "all-vendors" ? matrixRows.length : visibleRows.length;

  const exportTable: ExportTable =
    view === "all-vendors"
      ? {
          headers: [
            "Category",
            "Capability",
            ...dataset.vendors.flatMap((vendor) => [
              vendor.name + " availability",
              vendor.name + " score /10",
              vendor.name + " verified",
              vendor.name + " sources",
            ]),
          ],
          rows: matrixRows.map((row) => [
            row.category.name,
            row.capability.name,
            ...row.cells.flatMap((cell) => [
              (tr ? availabilityTr : availabilityLabels)[cell.entry.availability],
              cell.score,
              cell.entry.verifiedAt ?? "",
              cell.sources.map((source) => source.url).join(" "),
            ]),
          ]),
        }
      : {
          headers: [
            "Category",
            "Capability",
            leftVendor.name + " availability",
            leftVendor.name,
            rightVendor.name + " availability",
            rightVendor.name,
            "Assessment",
            leftVendor.name + " verified",
            rightVendor.name + " verified",
            leftVendor.name + " sources",
            rightVendor.name + " sources",
          ],
          rows: visibleRows.map((row) => [
            row.category.name,
            row.capability.name,
            (tr ? availabilityTr : availabilityLabels)[row.leftEntry.availability],
            row.leftEntry.title,
            (tr ? availabilityTr : availabilityLabels)[row.rightEntry.availability],
            row.rightEntry.title,
            (tr ? comparisonTr : comparisonStatusLabels)[row.assessment.status],
            row.leftEntry.verifiedAt ?? "",
            row.rightEntry.verifiedAt ?? "",
            row.leftSources.map((source) => source.url).join(" "),
            row.rightSources.map((source) => source.url).join(" "),
          ]),
        };

  function handleExportCsv() {
    downloadFile(
      "ai-ecosystem-atlas-" + view + ".csv",
      toCsv(exportTable),
      "text/csv;charset=utf-8",
    );
  }

  function handleExportExcel() {
    downloadFile(
      "ai-ecosystem-atlas-" + view + ".xls",
      toExcelXml(exportTable),
      "application/vnd.ms-excel",
    );
  }

  return (
    <section className="research-console" aria-label={tr ? "Araştırma konsolu" : "Research Console"}>
      <div className="console-toolbar">
        <FilterToolbar
          query={query}
          vendors={dataset.vendors}
          leftVendorId={leftVendorId}
          rightVendorId={rightVendorId}
          resultCount={resultCount}
          isFiltered={isFiltered}
          isPending={isPending || query !== deferredQuery}
          view={view}
          onQueryChange={handleQueryChange}
          onVendorChange={handleVendorChange}
          onSwapVendors={swapVendors}
          onReset={resetFilters}
        />
        <div className="console-toolbar__side">
          <div className="view-toggle" role="group" aria-label={tr ? "Karşılaştırma görünümü" : "Comparison view"}>
            {(["explorer", "vendors", "all-vendors"] as const).map((viewValue) => (
              <button
                type="button"
                aria-pressed={view === viewValue}
                key={viewValue}
                onClick={() =>
                  applyFilter((current) => ({ ...current, view: viewValue }))
                }
              >
                {(tr ? viewsTr : atlasViewLabels)[viewValue]}
              </button>
            ))}
          </div>
          <div className="export-controls" role="group" aria-label={tr ? "Sonuçları indir" : "Export results"}>
            <button type="button" onClick={handleExportCsv}>
              {tr ? "CSV indir" : "Export CSV"}
            </button>
            <button type="button" onClick={handleExportExcel}>
              {tr ? "Excel indir" : "Export Excel"}
            </button>
          </div>
        </div>
      </div>
      <div className="taxonomy-controls">
        <CategoryRail
          categories={dataset.categories}
          counts={categoryCounts}
          selectedCategoryId={categoryId}
          totalCount={allCategoryCount}
          onSelect={(value) =>
            applyFilter((current) => ({ ...current, categoryId: value }))
          }
        />
        <MobileFilterSheet>
          <FilterGroups
            showStatuses={view !== "all-vendors"}
            availability={availability}
            statuses={statuses}
            freshness={freshness}
            onAvailabilityChange={(value: Availability) =>
              applyFilter((current) => ({
                ...current,
                availability: toggleValue(current.availability, value),
              }))
            }
            onStatusChange={(value: ComparisonStatus) =>
              applyFilter((current) => ({
                ...current,
                statuses: toggleValue(current.statuses, value),
              }))
            }
            onFreshnessChange={(value: Freshness) =>
              applyFilter((current) => ({
                ...current,
                freshness: toggleValue(current.freshness, value),
              }))
            }
          />
        </MobileFilterSheet>
      </div>
      {constraints.length > 0 ? (
        <div className="active-filter-summary" aria-label={tr ? "Etkin filtreler" : "Active filters"}>
          <strong>{tr ? "Seçim" : "Active"}</strong>
          {constraints.map((constraint) => (
            <span key={constraint}>{constraint}</span>
          ))}
        </div>
      ) : null}
      <div className="console-body">
        <div className="comparison-surface">
          {view === "all-vendors" ? (
            matrixRows.length > 0 ? (
              <VendorMatrix rows={matrixRows} vendors={dataset.vendors} />
            ) : (
              <EmptyState constraints={constraints} onReset={resetFilters} />
            )
          ) : visibleRows.length > 0 ? (
            view === "explorer" ? (
              <ComparisonTable
                rows={visibleRows}
                leftVendor={leftVendor}
                rightVendor={rightVendor}
                expandedRowId={expandedRowId}
                onToggleRow={(rowId) =>
                  setExpandedRowId((current) => (current === rowId ? null : rowId))
                }
              />
            ) : (
              <VendorComparison
                rows={visibleRows}
                leftVendor={leftVendor}
                rightVendor={rightVendor}
                categories={dataset.categories}
                models={dataset.models}
                plans={dataset.plans}
                sources={dataset.sources}
              />
            )
          ) : (
            <EmptyState constraints={constraints} onReset={resetFilters} />
          )}
        </div>
      </div>
    </section>
  );
}
