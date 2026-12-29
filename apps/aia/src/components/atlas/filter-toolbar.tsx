"use client";
import { useTurkish } from "../language";
import { availabilityTr } from "@/lib/atlas-tr";
import { comparisonTr } from "@/lib/atlas-tr";
import { freshnessTr } from "@/lib/atlas-tr";

import type { CSSProperties } from "react";
import type {
  Availability,
  ComparisonStatus,
  Vendor,
} from "@/data/schema";
import { availabilityValues, comparisonStatusValues } from "@/data/schema";
import { freshnessValues, type Freshness } from "@/lib/freshness";
import {
  availabilityLabels,
  comparisonStatusLabels,
  freshnessLabels,
} from "@/lib/labels";
import type { AtlasView } from "@/lib/url-state";

type PrimaryToolbarProps = {
  query: string;
  vendors: readonly Vendor[];
  leftVendorId: string;
  rightVendorId: string;
  resultCount: number;
  isFiltered: boolean;
  isPending: boolean;
  view: AtlasView;
  onQueryChange: (query: string) => void;
  onVendorChange: (side: "left" | "right", vendorId: string) => void;
  onSwapVendors: () => void;
  onReset: () => void;
};

export function FilterToolbar({
  query,
  vendors,
  leftVendorId,
  rightVendorId,
  resultCount,
  isFiltered,
  isPending,
  view,
  onQueryChange,
  onVendorChange,
  onSwapVendors,
  onReset,
}: PrimaryToolbarProps) {
  const tr = useTurkish();
  const leftVendor = vendors.find(({ id }) => id === leftVendorId);
  const rightVendor = vendors.find(({ id }) => id === rightVendorId);
  const showVendorControls = view !== "all-vendors";

  return (
    <div
      className={
        showVendorControls ? "filter-toolbar" : "filter-toolbar filter-toolbar--no-vendors"
      }
      id="filter-toolbar"
      aria-busy={isPending}
    >
      <label className="search-control">
        <span>{tr ? "Özellik ara" : "Search capabilities"}</span>
        <input
          type="search"
          value={query}
          placeholder={tr ? "Özellik, ürün veya plan ara…" : "Search capabilities, products, plans…"}
          onChange={(event) => onQueryChange(event.currentTarget.value)}
        />
      </label>
      {showVendorControls ? (
        <div className="vendor-controls" aria-label={tr ? "Karşılaştırılan sağlayıcılar" : "Compared vendors"}>
          <label>
            <span>{tr ? "Sol sağlayıcı" : "Left vendor"}</span>
          <select
            value={leftVendorId}
            style={{ "--vendor-color": leftVendor?.accent } as CSSProperties}
            onChange={(event) => onVendorChange("left", event.currentTarget.value)}
          >
            {vendors
              .filter(({ id }) => id !== rightVendorId)
              .map((vendor) => (
                <option value={vendor.id} key={vendor.id}>
                  {vendor.name}
                </option>
              ))}
          </select>
        </label>
        <button
          className="vendor-controls__swap"
          type="button"
          aria-label={tr ? "Sağlayıcıları değiştir" : "Swap vendors"}
          title={tr ? "Sol ve sağ sağlayıcıları değiştir" : "Swap left and right vendors"}
          onClick={onSwapVendors}
        >
          <span aria-hidden="true">⇄</span>
        </button>
        <label>
          <span>{tr ? "Sağ sağlayıcı" : "Right vendor"}</span>
          <select
            value={rightVendorId}
            style={{ "--vendor-color": rightVendor?.accent } as CSSProperties}
            onChange={(event) => onVendorChange("right", event.currentTarget.value)}
          >
            {vendors
              .filter(({ id }) => id !== leftVendorId)
              .map((vendor) => (
                <option value={vendor.id} key={vendor.id}>
                  {vendor.name}
                </option>
              ))}
          </select>
        </label>
        </div>
      ) : null}
      <div className="result-actions">
        <p className="result-count" role="status" aria-live="polite">
          {resultCount} {tr ? "özellik gösteriliyor" : resultCount === 1 ? "capability shown" : "capabilities shown"}
        </p>
        {isFiltered ? (
          <button className="clear-button" type="button" onClick={onReset}>
            {tr ? "Filtreleri temizle" : "Clear filters"}
          </button>
        ) : null}
      </div>
    </div>
  );
}

type FilterGroupsProps = {
  showStatuses?: boolean;
  availability: readonly Availability[];
  statuses: readonly ComparisonStatus[];
  freshness: readonly Freshness[];
  onAvailabilityChange: (value: Availability) => void;
  onStatusChange: (value: ComparisonStatus) => void;
  onFreshnessChange: (value: Freshness) => void;
};

function FilterCheckbox<Value extends string>({
  value,
  label,
  selected,
  onChange,
}: {
  value: Value;
  label: string;
  selected: boolean;
  onChange: (value: Value) => void;
}) {
  return (
    <label className="filter-check">
      <input
        type="checkbox"
        checked={selected}
        onChange={() => onChange(value)}
      />
      <span>{label}</span>
    </label>
  );
}

export function FilterGroups({
  showStatuses = true,
  availability,
  statuses,
  freshness,
  onAvailabilityChange,
  onStatusChange,
  onFreshnessChange,
}: FilterGroupsProps) {
  const tr = useTurkish();
  return (
    <div className="filter-groups">
      <fieldset>
        <legend>{tr ? "Erişim" : "Availability"}</legend>
        {availabilityValues.map((value) => (
          <FilterCheckbox
            key={value}
            value={value}
            label={(tr ? availabilityTr : availabilityLabels)[value]}
            selected={availability.includes(value)}
            onChange={onAvailabilityChange}
          />
        ))}
      </fieldset>
      {showStatuses && <fieldset>
        <legend>{tr ? "Karşılaştırma" : "Comparison status"}</legend>
        {comparisonStatusValues.map((value) => (
          <FilterCheckbox
            key={value}
            value={value}
            label={(tr ? comparisonTr : comparisonStatusLabels)[value]}
            selected={statuses.includes(value)}
            onChange={onStatusChange}
          />
        ))}
      </fieldset>}
      <fieldset>
        <legend>{tr ? "Güncellik" : "Freshness"}</legend>
        {freshnessValues.map((value) => (
          <FilterCheckbox
            key={value}
            value={value}
            label={(tr ? freshnessTr : freshnessLabels)[value]}
            selected={freshness.includes(value)}
            onChange={onFreshnessChange}
          />
        ))}
      </fieldset>
    </div>
  );
}
