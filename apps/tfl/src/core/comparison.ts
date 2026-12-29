import { createSimulation, runToEnd } from "./simulation";
import { scenarioRequests } from "./scenarios";
import { metrics } from "./metrics";
import type { Config, ScenarioId, Policy } from "./types";

/**
 * Karşılaştırma çalıştırmasının girdisi. Arayüzdeki taslakla aynı yapıdadır
 * ama burada yeniden bildirilir: çekirdek bir React bileşenine bağımlı olmaz.
 *
 * The controls a comparison run starts from. Structurally identical to the UI
 * draft, declared here so the core never depends on a React component.
 */
export interface ComparisonDraft {
  config: Config;
  scenarioId: ScenarioId;
  count: number;
  promptTokens: number;
  output: number;
}

/** One row of the published comparison table. */
export interface ComparisonRow {
  policy: Policy;
  slots: number;
  ttft: number | null;
  itl: number | null;
  e2e: number | null;
  queue: number | null;
  throughput: number;
  requestThroughput: number;
  tokens: number;
  completed: number;
  rejected: number;
  duration: number;
}

/**
 * Karşılaştırmanın sunduğu politika/yer ızgarası, yinelenenler çıkarılmadan
 * önce. `static` iki kez görünür: tek yer ve tam kapasite.
 *
 * The policy/slot grid the comparison offers, before deduplication. `static`
 * appears twice on purpose: one slot, then full capacity.
 */
export const comparisonGrid = (
  maxActive: number,
): { policy: Policy; slots: number }[] => [
  { policy: "static", slots: 1 },
  { policy: "static", slots: maxActive },
  { policy: "continuous", slots: maxActive },
  { policy: "fair", slots: maxActive },
];

/**
 * Verilen taslaktan dört aday satırı sonuna kadar koşturur. Saf fonksiyondur:
 * girdiyi değiştirmez, ağ oluşturmaz ve UI'a bağlı değildir. Bu yüzden
 * `comparison.worker.ts` yalnızca mesaj kuyruğunu sarar ve tablodaki her
 * sayı burada, test edilebilir biçimde üretilir.
 *
 * Runs every candidate row to completion from the given draft. Pure: it does
 * not mutate its input, spawn no worker and knows no UI. The worker therefore
 * only wraps the message queue, and every number the table prints is produced
 * here, where a test can reach it.
 */
export function comparePolicies(draft: ComparisonDraft): ComparisonRow[] {
  // One workload is built once and handed to every run, so the policies are
  // compared on identical requests rather than on four regenerated samples.
  const specs = scenarioRequests(
    draft.scenarioId,
    draft.count,
    draft.promptTokens,
    draft.output,
    draft.config.seed,
  );
  return comparisonGrid(draft.config.maxActive)
    .filter(
      (x, i, rows) =>
        rows.findIndex((r) => r.policy === x.policy && r.slots === x.slots) ===
        i,
    )
    .map((x) => {
      const s = runToEnd(
        createSimulation(
          { ...draft.config, policy: x.policy, maxActive: x.slots },
          specs,
        ),
      );
      return {
        ...x,
        ...metrics(s),
        completed: s.requests.filter((r) => r.state === "completed").length,
        rejected: s.requests.filter((r) => r.state === "rejected").length,
        duration: s.time,
      };
    });
}