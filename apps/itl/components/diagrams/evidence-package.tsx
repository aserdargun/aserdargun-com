import { original, type Translate } from "@/lib/display";
import type { EvidencePackage as EvidencePackageData } from "@/lib/domain/types";

export interface EvidencePackageProps {
  readonly t?: Translate;
  readonly title: string;
  readonly caption?: string;
  readonly evidencePackage: EvidencePackageData;
}

export function EvidencePackage({
  t = original,
  title,
  caption,
  evidencePackage,
}: EvidencePackageProps) {
  const { dataset, provenance } = evidencePackage;

  return (
    <figure className="diagram-figure evidence-package" aria-label={title}>
      <div className="evidence-package__heading">
        <h2 className="diagram-figure__title">{title}</h2>
        <p>{evidencePackage.experimentId}</p>
      </div>

      {provenance.synthetic ? (
        <p className="diagram-disclosure">
          {t("Conceptual demonstration — synthetic fixture results.")}
        </p>
      ) : null}

      <section aria-label={t("Hypothesis and assumptions")}>
        <h3>{t("Hypothesis — not tested")}</h3>
        <p>{t(evidencePackage.hypothesis.statement)}</p>
        <ul className="diagram-ledger-list">
          {evidencePackage.assumptions.map((assumption) => (
            <li key={assumption}>{t(assumption)}</li>
          ))}
        </ul>
      </section>

      <section aria-label={t("Replay identity")}>
        <h3>{t("Replay identity")}</h3>
        <dl className="technical-ledger">
          <div>
            <dt>{t("Behavior version")}</dt>
            <dd>{provenance.behaviorVersion}</dd>
          </div>
          <div>
            <dt>{t("Experiment version")}</dt>
            <dd>{provenance.experimentVersion}</dd>
          </div>
          <div>
            <dt>{t("World version")}</dt>
            <dd>{provenance.worldVersion}</dd>
          </div>
          <div>
            <dt>{t("Metric version")}</dt>
            <dd>{provenance.metricVersion}</dd>
          </div>
          <div>
            <dt>{t("Snapshot tick")}</dt>
            <dd>
              {provenance.tick} / {t(provenance.tickUnit)}
            </dd>
          </div>
        </dl>
      </section>

      <section aria-label={t("Experiment record")}>
        <h3>{t("Experiment record")}</h3>
        <dl className="technical-ledger">
          <div>
            <dt>{t("Model")}</dt>
            <dd>{evidencePackage.model.version}</dd>
          </div>
          <div>
            <dt>{t("Model status")}</dt>
            <dd>{t(evidencePackage.model.status)}</dd>
          </div>
          <div>
            <dt>{t("Dataset")}</dt>
            <dd>{dataset.version}</dd>
          </div>
          <div>
            <dt>{t("Feature set")}</dt>
            <dd>{t(evidencePackage.featureSet)}</dd>
          </div>
          <div>
            <dt>{t("Validation")}</dt>
            <dd>{t(evidencePackage.validationMethod)}</dd>
          </div>
          <div>
            <dt>{t("Twin version")}</dt>
            <dd>{provenance.twinVersion}</dd>
          </div>
          <div>
            <dt>{t("Asset version")}</dt>
            <dd>{provenance.assetVersion}</dd>
          </div>
          <div>
            <dt>{t("Dataset version")}</dt>
            <dd>{provenance.datasetVersion}</dd>
          </div>
          <div>
            <dt>{t("Simulator version")}</dt>
            <dd>{provenance.simulatorVersion}</dd>
          </div>
          <div>
            <dt>{t("Feature pipeline")}</dt>
            <dd>{provenance.featurePipelineVersion}</dd>
          </div>
          <div>
            <dt>{t("Provenance model")}</dt>
            <dd>{provenance.modelVersion}</dd>
          </div>
          <div>
            <dt>{t("Code version")}</dt>
            <dd>{provenance.codeVersion}</dd>
          </div>
          <div>
            <dt>{t("Configured asset")}</dt>
            <dd>{t(provenance.experimentConfiguration.assetId)}</dd>
          </div>
          <div>
            <dt>{t("Problem")}</dt>
            <dd>{t(provenance.experimentConfiguration.problem)}</dd>
          </div>
          <div>
            <dt>{t("Configured feature set")}</dt>
            <dd>{t(provenance.experimentConfiguration.featureSet)}</dd>
          </div>
          <div>
            <dt>{t("Algorithm")}</dt>
            <dd>{t(provenance.experimentConfiguration.algorithm)}</dd>
          </div>
          <div>
            <dt>{t("Configured validation")}</dt>
            <dd>{t(provenance.experimentConfiguration.validation)}</dd>
          </div>
          <div>
            <dt>{t("Random seed")}</dt>
            <dd>{provenance.randomSeed}</dd>
          </div>
          <div>
            <dt>{t("Timestamp label")}</dt>
            <dd>{t(provenance.timestampLabel)}</dd>
          </div>
        </dl>
      </section>

      <section aria-label={t("Qualified evidence")}>
        <h3>{t("Qualified evidence")}</h3>
        <div
          className="diagram-table-region"
          role="region"
          aria-label={t(
            "Qualified evidence, scroll horizontally to inspect all columns",
          )}
          tabIndex={0}
        >
          <table className="diagram-table">
            <thead>
              <tr>
                <th scope="col">{t("Evidence")}</th>
                <th scope="col">{t("Summary")}</th>
                <th scope="col">{t("Strength")}</th>
                <th scope="col">{t("Origin")}</th>
              </tr>
            </thead>
            <tbody>
              {evidencePackage.evidence.map((item) => (
                <tr key={item.id}>
                  <th scope="row">{item.id}</th>
                  <td>{t(item.summary)}</td>
                  <td>{t(item.strength)}</td>
                  <td>
                    {t(
                      item.synthetic
                        ? "Synthetic fixture"
                        : "Recorded evidence",
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-label={t("Metric results")}>
        <h3>{t("Metric results")}</h3>
        <div
          className="diagram-table-region"
          role="region"
          aria-label={t(
            "Evidence metrics, scroll horizontally to inspect all columns",
          )}
          tabIndex={0}
        >
          <table className="diagram-table">
            <thead>
              <tr>
                <th scope="col">{t("Metric")}</th>
                <th scope="col">{t("Result")}</th>
              </tr>
            </thead>
            <tbody>
              {evidencePackage.metrics.map((metric) => (
                <tr key={metric.id}>
                  <th scope="row">{t(metric.label)}</th>
                  <td>{t(metric.displayValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-label={t("Operating regimes")}>
        <h3>{t("Operating regimes")}</h3>
        <ul className="diagram-ledger-list">
          {evidencePackage.operatingRegimes.map((regime) => (
            <li key={regime}>{t(regime)}</li>
          ))}
        </ul>
      </section>

      <section aria-label={t("Limitations")}>
        <h3>{t("Limitations")}</h3>
        <ul className="diagram-ledger-list">
          {evidencePackage.limitations.map((limitation) => (
            <li key={limitation}>{t(limitation)}</li>
          ))}
        </ul>
      </section>

      <section aria-label={t("Uncertainty, explainability, and provenance")}>
        <h3>{t("Uncertainty, explainability, and provenance")}</h3>
        <dl className="technical-ledger">
          <div>
            <dt>{t("Uncertainty")}</dt>
            <dd>{t(evidencePackage.uncertainty)}</dd>
          </div>
          <div>
            <dt>{t("Explainability")}</dt>
            <dd>{t(evidencePackage.explainability)}</dd>
          </div>
          <div>
            <dt>{t("Dataset source")}</dt>
            <dd>{t(dataset.provenance.source)}</dd>
          </div>
          <div>
            <dt>{t("Dataset disclosure")}</dt>
            <dd>{t(dataset.provenance.statement)}</dd>
          </div>
          <div>
            <dt>{t("Experiment source")}</dt>
            <dd>{t(provenance.source)}</dd>
          </div>
          <div>
            <dt>{t("Experiment disclosure")}</dt>
            <dd>{t(provenance.statement)}</dd>
          </div>
          <div>
            <dt>{t("Author agent")}</dt>
            <dd>{t(provenance.authorAgent)}</dd>
          </div>
        </dl>
      </section>

      <p className="evidence-package__authority">
        {t(
          "Human engineer retains decision authority. This package does not authorize control, maintenance action, or safety certification.",
        )}
      </p>
      <section aria-label={t("Separate authorities")}>
        <h3>{t("Four separate authorities")}</h3>
        <dl className="technical-ledger">
          <div>
            <dt>{t("Train a model")}</dt>
            <dd>
              {t(
                "Not performed. A future training run requires its own authorization.",
              )}
            </dd>
          </div>
          <div>
            <dt>{t("Recommend an action")}</dt>
            <dd>
              {t("No operational recommendation is issued by this fixture.")}
            </dd>
          </div>
          <div>
            <dt>{t("Approve an inference model")}</dt>
            <dd>
              {t(
                "Requires separate engineering review for a named model version and use.",
              )}
            </dd>
          </div>
          <div>
            <dt>{t("Change a physical setpoint")}</dt>
            <dd>
              {t(
                "Outside Phase 1. An inference approval never grants this authority.",
              )}
            </dd>
          </div>
        </dl>
      </section>
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  );
}
