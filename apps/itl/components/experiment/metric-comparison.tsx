import { original, type Translate } from "@/lib/display";
import type { MetricResult } from "@/lib/domain/types";

export interface MetricComparisonProps {
  readonly t?: Translate;
  readonly metrics: readonly MetricResult[];
}

export function MetricComparison({
  t = original,
  metrics,
}: MetricComparisonProps) {
  return (
    <div
      aria-label={t(
        "Synthetic fixture metrics, scroll horizontally to inspect all columns",
      )}
      className="experiment-metrics__region"
      role="region"
      tabIndex={0}
    >
      <table
        aria-label={t("Synthetic fixture metrics")}
        className="experiment-metrics"
      >
        <thead>
          <tr>
            <th scope="col">{t("Metric")}</th>
            <th scope="col">{t("Synthetic fixture result")}</th>
          </tr>
        </thead>
        <tbody>
          {metrics.map((metric) => (
            <tr key={metric.id}>
              <th scope="row">{t(metric.label)}</th>
              <td>{t(metric.displayValue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
