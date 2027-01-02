# Cloudflare mirror

The Worker uses the Azure release artifacts for the public portfolio, its unpinned
application subdirectories and the pinned JEPA Lab snapshot. The deployment has
a workers.dev address. Its configuration contains no custom domains or DNS rules.

## Automatic deployment

The portal workflow validates the catalog and staged output on every production
run. If it updates the catalog, the bot queues a new run on that exact commit
and upload waits for the new run. The shared deployment queue keeps the Azure build, Worker upload and
browser verification together. The Cloudflare job starts only after the
production Azure upload succeeds. Pull requests run validation without publishing.
The job reuses the same six build artifacts, verifies their hashes and rebuilds
the release manifest with the exact Git commit and GitHub run ID. A dry run
and live checks on aserdargun.com must pass before Wrangler can publish.

The GitHub environment `cloudflare` allows only the `main` branch. Store
`CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` there. Use a Cloudflare
[account token](https://developers.cloudflare.com/workers/authorization/)
scoped to **Specified Workers** with **Individual Workers Editor** on
`aserdargun-com`. No DNS or zone access is required. Only the upload step
receives these secrets. The CLI and its dependencies are locked in `cli/`.

Both endpoints must match the local manifest and application entry hashes,
including the pinned JEPA snapshot. Both language versions of the catalog and
`portfolio.json` must match the package byte for byte. The workflow saves
`catalog-azure.json` and `catalog-cloudflare.json` with the per-app revisions
and live marker addresses in the `catalog-verification-<attempt>` artifact.
The checks also compare both homepages,
weekly-data.json and the reassembled CPU layout, and check the archive with a
read-only request. A mismatch fails the workflow. The weekly data job waits
for this workflow and initiates a fresh deployment if no data changed but
the mirror is missing or serving a different release or data file.

If Cloudflare fails after Azure is live, fix the cause and rerun the failed
job while that Azure release is still current and its artifacts are available.
Otherwise run the portal workflow on the current main branch. A fresh
deployment replaces both copies. The local procedure below is a fallback.

## Browser verification

After both releases match, two independent Playwright jobs exercise the Azure
and Cloudflare entry points. Neither job has deployment credentials. Every
published application must respond to a specific action in Chromium at 1440 ×
1000 and 390 × 844 for both Turkish and English entry links. English-only apps
stay in English. The catalog drives the test list and each new code needs an
action in `tools/live-apps/interactions.mjs`.

The workflow fails for an incorrect release, missing scenario or failed check.
Each job reports its results and retries in the Actions summary and keeps the
JSON results and any failure screenshots for seven days. A failed browser test
does not roll back the two live deployments.

To reproduce a run, set `LIVE_TARGET` to `azure` or `cloudflare`, `LIVE_COMMIT`
to the full deployed SHA, and `AZURE_RUN_ID` to its Actions run ID from
[`portfolio-release.json`](https://aserdargun.com/portfolio-release.json).
From `tools/live-apps` run `npm ci --ignore-scripts`, `npm run browser` and
`npm test`. Run `LIVE_REPORT=test-results node summary.mjs` to check coverage.

## Manual recovery

Use Node.js 22, the authenticated GitHub CLI and an authenticated Wrangler CLI.
Fetch the current main branch and run these commands from the repo root while
the six build artifacts of the successful portal run are still available
(retention is one day).

```sh
git fetch origin main
node --test cloudflare/worker.test.mjs
node cloudflare/publish.mjs --dry-run
node cloudflare/publish.mjs
```

Set `WRANGLER_BIN` to the absolute executable path if Wrangler is installed
locally. Use the account owning `aserdargun-com.aserdargun.workers.dev`.
The script checks the published run and source commit, uses a temporary Git
worktree to reproduce the public release, compares the manifests and uploads
the Worker with `--keep-vars`. If GitHub has already expired the artifacts,
run the main portal workflow again, confirm the new production release and
let the automatic mirror job finish.

## Runtime checks

The upload copies only the allowlisted build. Static assets handle HTML and
styles. The Worker handles the archive API and localized SPA paths. The 31 MB
CPU layout is stored in two parts and served as a single byte stream at
`/cpu/physical/rv32im.gds`. Verify its SHA-256 digest against the public export.

Keep the container-scoped credential in the Worker secret
`AZURE_STORAGE_TARGET`. The API uses the same validation module as AGR.
Never put the signed URL in Git, public artifacts, request logs or screenshots.
For rotation, update the secret and Azure settings together. Use a read-only
GET on `/api/archive?limit=1` to check both endpoints. Avoid production writes
as test fixtures. Check `/portfolio-release.json`, each app's deployment marker
and the JEPA release on both hosts after upload.
