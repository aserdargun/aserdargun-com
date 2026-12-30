import assert from "node:assert/strict";
import { readPortfolio } from "../portal-release.mjs";
import { site } from "../portfolio/config.mjs";
import { forOrigin, mirror, requireRelease } from "../../cloudflare/verify-release.mjs";

// Keep these checks independent of the deploy credential. The browser job only
// needs to read the public manifests, including when it retries a failed test.
export async function checkRelease(sha, runId, request = fetch) {
  const load = origin => readPortfolio(forOrigin(origin, request), null);
  const [azure, worker] = await Promise.all([load(site), load(mirror)]);
  requireRelease(azure, sha, runId);
  assert.deepEqual(worker, azure, "The Cloudflare release differs from Azure");
}

export default async function verifyBeforeAndAfter() {
  const { LIVE_COMMIT, AZURE_RUN_ID } = process.env;
  const check = () => checkRelease(LIVE_COMMIT, AZURE_RUN_ID);
  await check();
  return check;
}
