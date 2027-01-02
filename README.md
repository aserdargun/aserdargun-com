# AI Learning System

A bilingual public learning system by Serdar Gündoğdu. English starts at `/`
and Turkish at `/tr/`; the retired `/en/` duplicate permanently redirects to `/`.

The homepage introduces Serdar and three selected projects. The profile links
to the Watt2Work community in the selected language. At `#learning`,
the mind map groups the applications into eight illustrated topics around
AIA, with ILM as a separate invitation to play. Choose a topic for a guided
path or open an application directly. The **Learning flow** view retains the
nine stages, family frames and arrows. Both views and their links work
without JavaScript. On phones the mind map reads vertically and the flow
supports pinch zoom. The site footer follows the selected view directly.

- `/about/` and `/tr/about/` contain the personal introduction, interactive
  ASCII/pixel portraits, eight-stage career journey, working principles,
  credentials, and future direction.
- `/journey/` and `/tr/journey/` contain the learning path, six detailed learning stages, and the physical AI horizon, colony labs, and companion GEX / ADP / RLV / TFL / DLM / ARL / LHA / WML / PDT / DTR / TSF / AUD / VLA / HEX / DPL / CUL / AOS / MEM learning experiences. DCL follows the LCL / CLD deployment choices with explicit workload assumptions.
- `/applications/` and `/tr/applications/` contain the complete application map,
  localized search, layer filters, and expandable evidence and knowledge links.
- `/now/` and `/tr/now/` retain dated current work; the historical snapshots keep
  their original article content and dates.
- `/memory/` and `/tr/memory/` contain authored public research and decisions.
- `/llms.txt` guides agents to the public pages and `portfolio.json`; structured
  website and person metadata connects the learning system to its author.

Older homepage links to `#journey`, career stages, `#about`, `#approach`, and
`#apps` continue to the corresponding new page. Language switches retain the
current page. Existing application names remain their canonical product names;
**AI Learning System** is the root site's identity.

## Application source

[The application index](apps/README.md) links the source, validation workflows
and original Git history. The portal publishes the catalog’s application builds including
[AOS](apps/aos/) and [DTR](apps/dtr/) under their three-letter paths, plus the
pinned JEPA Lab snapshot. CTM stays unpublished. INF, NXT and STK remain separate.

The Azure workflow installs each application's locked dependencies and builds
six batches. The final job checks the source revision and file hashes before
merging the static exports with the portal. Only the production branch deploys.
AGR uses the managed Functions API at `/api/archive`. Configure its existing
storage target in the production Azure application settings.

To reproduce a complete build in a clean checkout with Node.js 22, run

```sh
npm ci
npm test
node tools/portfolio-build.mjs build
npm run build:site
node tools/portfolio-build.mjs compose
(cd apps/agr && node scripts/sync-api-contract.mjs)
```

### Working on application packaging

The site catalog and [language routes](tools/application-links.mjs) must agree.
[Build plans](tools/portfolio/config.mjs) cover the application exports. The
standalone redirect list is independent because new applications can start
directly under the portal. Azure and Cloudflare share the [localized SPA
routes and entry redirects](tools/portfolio/routes.mjs).

- Run `npm run test:portfolio` for the local packaging, preview server and
  Worker tests. They use isolated fixtures and require no cloud credentials.
- Run `node tools/portfolio-build.mjs build agr wml` to install, build and
  stage selected applications. AGR and WML use the [same release and preview
  tools](tools/lab-release/) and keep their individual package commands.
- Use `node tools/portfolio-build.mjs stage agr` to retry relocation on an
  existing export. Rebuild after changing application source or build flags.
- Once all exports are staged, run `node tools/portfolio-build.mjs compose`.
  It verifies revisions, payloads and budgets and checks local HTML references
  at their final paths. A failed composition leaves the previous output in
  place. The separate `npm run build:site` command resets it to the portal
  and pinned snapshot alone.
- Run `node cloudflare/prepare.mjs` to verify the assembled application files
  and prepare the mirror locally. This command makes no uploads.

### Hosting and legacy addresses

The public hostname stays on Azure. The 36 former app hosts serve small
redirect pages from their existing Azure resources. Browser navigation
preserves paths, query parameters and fragments. With JavaScript disabled,
a refresh and link lead to the application home. The first response is HTML
with status 200. AGR retains its original archive endpoint for older clients.
The manual `legacy-addresses.yml` workflow accepts a space-separated list of
codes and checks the destination before publishing. Use it only when the
redirect itself changes. Keep these resources while DNS still points at them.

[The Cloudflare mirror](https://aserdargun-com.aserdargun.workers.dev/) serves
the same static release from Workers and shares AGR's append-only data store.
GitHub Actions publishes and checks this copy after each successful Azure deployment.
See the [release guide](cloudflare/README.md) for verification and recovery.

### JEPA Lab under /jpa/

[JEPA Lab](https://aserdargun.com/jpa/) is a companion to WFM alongside WML. Its [public source](apps/jpa/) lives in this repository. The root site deploys only its verified static snapshot. The catalog release SHA identifies the source revision in jpa/release.json. The portal workflow publishes that revision.

For an update, run npm ci and npm run validate inside `apps/jpa` from a clean, committed source checkout. Replace the jpa/ snapshot with its dist/ output. Run `npm run sync:catalog` and `npm test` at the repository root. The artifact tests check the file set, byte counts and hashes against the release manifest.

## Extending the learning system

Add public applications and reciprocal relationships in `data/living-system.json`.
The generator builds the homepage introduction, diagram, discovery sections, application rows, search metadata,
and `portfolio.json` from that source. Every new application must declare its
layer and keep research, verification, and release dates separate.

`data/system-focus.json` stages approved additions that are not yet registered in
the canonical catalog. `tools/system-focus.mjs` merges them into the homepage
diagram with bilingual subtitles, and a canonical record always takes precedence.
That staged list is currently **empty**: DPL, CUL and AOS are registered under HNS,
MEM under CTX, POL under GPU, and PDT, DTR, TSF and AUD under ITL. The registered
catalog and the diagram must contain the same applications.

Every application explicitly declares `parentApp`: `null` for a top-level
application, or the three-letter code of its owner for a sub-application.
Ownership is separate from `upstreamApps` / `downstreamApps`, which describe
learning flow. Children share their parent's layer and appear directly beneath
them in both the entry grid and application table, including nested lists on
mobile. The validator rejects unknown parents, ownership cycles, mismatched
layers, and missing reciprocal learning links.

The mind map in `tools/learning-mind-map.mjs` uses the same nodes and localized
URLs as the learning flow. Add each new code to a topic and give it compact
English and Turkish labels. The generator checks coverage and rejects duplicates.
Each topic has a distinct symbol, color and three suggested stops. The reading
order is editorial. Hovering or focusing an application highlights its actual
upstream and downstream neighbors in the catalog. The default map exposes
`data-learning-app`, and the alternate SVG exposes `data-flow-app`.

The bilingual flow SVG is generated by `tools/learning-diagram.mjs` using the approved
nine-stage layout: an architect lane above eight topical lanes. Labels use
localized `diagramLabel` values. Eleven explicit family frames enclose their
owning applications and children; the vision frame holds CVL below VIS. DCL
sits between LCL and CLD inside their shared frame. CTX exchanges feedback
with both SEC and EVL. Arrows between framed applications meet frame midpoints, and every
lane keeps the same 22px padding above and below its content. Every added node
needs an explicit position.
Geometry checks cover node/frame collisions, child containment, orthogonal
routes, declared bus junctions, and arrowheads landing on target boundaries.
Extend the layout if a growing family needs more space; never hide an application
to make it fit. Regenerate with `npm run generate:site` and verify both languages.
The detailed learning path remains in the Journey pages.

In the public catalog, ADP and RLV belong to USL, TFL and DLM
to LLM, and ARL, DPL, LHA, CUL, AOS, AGR, RSI and DGM to HNS. MEM belongs to CTX.
[DLM](apps/dlm/) compares left-to-right and masked generation of two fields in a synthetic shift note. The step counts describe prediction passes. Neither duration nor hardware performance is measured.
[RLV](apps/rlv/) compares two verifiable rewards on the same P-101 forecasts and decisions.
DGM follows RSI with an interactive version archive and a comparison of parent selection methods.
[LHA](apps/lha/) follows agent runtime, memory and decision work with a three-shift handover simulation. Its two reference runs share one synthetic incident. EVL continues the evaluation path.
[BLD](apps/bld/) is a Blood programming lab under POL, inside the compute frame.
PRH joins WML and JPA under WFM. DCL is an independent deployment decision laboratory
that builds on both LCL and CLD; it is not owned by either one. These relationships
appear in both languages on the homepage, diagram, Journey and application map.
The ILS package repository is shared infrastructure, not a deployed application.
Its generated [portfolio coverage report](https://github.com/aserdargun/ils-aserdargun/blob/main/docs/PORTFOLIO-COVERAGE.md)
distinguishes public application visibility, dated ILS package adoption and
captured semantic-handoff catalogs. A public listing alone does not establish
ILS adoption or an implemented context receiver.
AOS's homepage subtitle describes its target agent architecture. Its public site
presents an architectural design; publication does not establish a running
agent runtime or a verified open-source application release. DPL, CUL and MEM
are deterministic browser simulations with synthetic inputs, and AOS documents a
design rather than a shipped runtime.

## Verification and freshness

The portal workflow derives `releaseSha` from the last commit touching each
`apps/<code>/` directory. JPA uses the checked snapshot in `jpa/release.json`.
Only a changed release gets a new UTC `lastReleased` date. A deployment leaves
`lastVerified` (public identity and scope), `updatedAt` and `researchCutoff`
alone. Research and scope checks have their own evidence.

Each run regenerates the public registry and both catalog languages, then
checks them against the actual application artifacts. Pull requests only
validate. If the catalog needs changes on `main`, a separate job reproduces
the tested tree and commits only the canonical catalog and its three public
outputs. A newer `main` takes precedence. The bot queues a deployment for the
exact catalog commit. A matching catalog deploys directly with no extra commit.

The first run confirms the candidate. Publication is confirmed by the deployment
run after it checks the live manifests, entry hashes, `/portfolio.json` and both
language pages on Azure and Cloudflare. The `catalog-verification-<attempt>`
artifact retains per-app comparisons for 30 days. If dispatch fails, run
`Azure Static Web Apps CI/CD` on the latest `main` to resume.

To preview the catalog locally, use `npm run sync:catalog` after committing
the app changes in a checkout with full Git history. To audit the live site
independently, run one of the following commands.

```bash
npm run verify:applications            # addresses, releases, staleness
npm run verify:applications:offline    # staleness only, no network
npm run verify:applications -- --json verify-report.json
```

The verifier reads `data/living-system.json`, checks the identity of each live
application and validates its entry page against the published SHA-256 digest.
It compares the source revision with the release in the catalog. With a
`GH_TOKEN` that can read Actions, it also verifies the exact production run
and its commit. The command never rewrites the catalog.

The weekly `Verify published applications` workflow runs the same command with a
30-day staleness window and uploads `verify-report.json`. A red scheduled run
means a public address, a release record or a verification date needs attention.

## Public copy and agent surface

Homepage descriptions in both locales must state the current application count,
and `llms.txt` must list every registered application with its address. The site
validator enforces both and rejects the retired five-layer overview copy, so
structure changes cannot leave stale meta descriptions behind. `portfolio.json`
and `schemas/aserdargun-app.schema.json` remain the machine-readable surfaces
the reading guide points at.

## Development

Install the project metadata from the lockfile, then start the dependency-free
local preview server:

```bash
npm ci
npm run dev
```

Open http://127.0.0.1:4173. The host and port can be overridden with `HOST` and
`PORT` environment variables.

Stop the managed preview from another terminal with:

```bash
npm run stop
```

The Codex environment exposes matching `Run`, `Stop`, and `Validate` actions.
`Stop` affects only the preview registered for the current worktree and is a
successful no-op when no managed preview is running.

## Validation

Run the complete validation gate:

```bash
npm test
```

For focused troubleshooting, run an individual check:

```bash
npm run check:js
npm run test:deployment
npm run test:portfolio
npm run test:environment
npm run test:portrait
npm run test:server
npm run test:stop
npm run validate:site
```

`npm run verify:applications` is the network-backed freshness pass over the
published catalog. It never writes to `data/living-system.json` and is not part
of `npm test`; the weekly `Verify published applications` workflow runs it.

`tools/validate-site.mjs` also encodes the list of retired project URLs
(Stackfolio, PIPolars, PIWebAPI, SWAPP, SCADA Nerve, Industry-Learn,
Scikit-Play, Aeon-Play, PyTorch-Play, DSML101). Those projects were removed
from this site deliberately; the validator fails if any of them reappear.

## Portfolio federation

`data/living-system.json` is the canonical, human-reviewed public source for
application identities, relationships, research cutoffs, verification dates,
and release evidence. `tools/portfolio-registry.mjs` projects that allowlisted
data into the machine-readable `portfolio.json` registry; the application map
uses the same projection when generating the bilingual portal.

Generate both the registry and the public pages:

```bash
npm run generate:site
```

Check that committed generated output has not drifted:

```bash
npm run check:generated
```

The per-application public manifest contract is documented as JSON Schema in
`schemas/aserdargun-app.schema.json`. Private NXT records are never inferred or
copied into the registry or Knowledge pages; only explicitly authored public
records in the canonical source are renderable.

## Public deployment artifact

`npm run build:site` produces `.site-dist/` from the shared public-file allowlist.
Azure uploads this directory after validation. Repository configuration, tooling,
source data, local worktrees, and private application records are excluded.
The preview uses the same boundary, applies configured redirects and security
headers, and serves self-hosted fonts with their correct MIME type.

Mobile navigation supports Tab / Shift+Tab, Escape, and focus restoration.
Without JavaScript, the navigation remains visible. The interactive learning
map exposes its application links as a labelled group to assistive technology.

## Assets

- **Fonts:** self-hosted Inter variable subsets in `fonts/` (latin +
  latin-ext, preloaded) — no third-party font requests.
- **Portraits:** WebP primaries with palette-quantized PNG fallbacks
  (640×800, ≤250 KB) in `images/career/`.
- **Open Graph:** 1200×630 JPEG (≤400 KB) at `images/og-ascii.jpg` and
  `images/og-ascii-tr.jpg`.

DTR appears in the application map, Journey companion labs, homepage and registry.
Its six synthetic scenarios, independent twin, explicit human approval and JSON
records are browser-only learning tools. ITL ownership and the PDT relationship
describe learning context, not shared state, field connectivity or ILS adoption.
The release catalog records the monorepo source revision for DTR and links to its public source under `apps/dtr`.

[TSF](apps/tsf/) follows PDT and DTR on the twins path. Its 400 synthetic
P-101 runs compare [Chronos-Bolt Tiny, TimesFM 2.5 and Moirai 2.0](https://aserdargun.com/tsf/?lang=en&scope=models)
against the last reading and the DTR twin. Switch the target to rescore
the same forecasts. Under model mismatch, the lowest-error method changes
on [run 59 among the three models](https://aserdargun.com/tsf/?lang=en&scope=models&scenario=mismatch&seed=59)
and [run 45 in the original experiment](https://aserdargun.com/tsf/?lang=en&scope=original&scenario=mismatch&seed=45). WFM and EVL connect the
experiment to model assumptions and evaluation. Optional `searchTerms`
in the catalog extend both the bilingual app search and shared navigation.

[AUD](apps/aud/) pairs a fictional operator report with synthetic pump sound
and vibration. Compare stored speech recognition results and listen to a
[false alarm](https://aserdargun.com/aud/?lang=en&step=errors) under unfamiliar
noise. All signals and controls work without a microphone or an external API.

[VLA](apps/vla/) connects CVL and WML to HEX under ENG. The virtual robot
inspects two P-101 gauges in [Turkish](https://aserdargun.com/vla/?lang=tr)
or [English](https://aserdargun.com/vla/?lang=en). Its synthetic observations,
decision rules and separate target and pressure scores run in the browser.

## Navigation and application language

The primary navigation contains Home, Applications and About. Home is the entry
page and links to the full application catalog. Application entry URLs are
centralized in `tools/application-links.mjs`, using each app’s supported locale
path or query parameter. CLD supports both Turkish and English.
