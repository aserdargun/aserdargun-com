"use client";
import { useTurkish } from "../language";
import { availabilityTr } from "@/lib/atlas-tr";
import { comparisonTr } from "@/lib/atlas-tr";

import type { Availability, ComparisonStatus } from "@/data/schema";
import {
  availabilityLabels,
  comparisonStatusLabels,
} from "@/lib/labels";

type StatusBadgeProps =
  | { kind: "availability"; value: Availability }
  | { kind: "assessment"; value: ComparisonStatus };

export function StatusBadge(props: StatusBadgeProps) {
  const tr = useTurkish();
  const label =
    props.kind === "availability"
      ? (tr ? availabilityTr : availabilityLabels)[props.value]
      : (tr ? comparisonTr : comparisonStatusLabels)[props.value];

  return (
    <span className={`status-label status-label--${props.value}`}>{label}</span>
  );
}
