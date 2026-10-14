import { comparePolicies, type ComparisonDraft } from "./comparison";

// The worker owns only the message queue. The table's numbers are produced by
// comparePolicies, which is pure and therefore testable without a worker host.
self.onmessage = (e: MessageEvent<ComparisonDraft>) => {
  try {
    self.postMessage({ result: comparePolicies(e.data) });
  } catch (error) {
    self.postMessage({
      error: error instanceof Error ? error.message : "Comparison failed",
    });
  }
};