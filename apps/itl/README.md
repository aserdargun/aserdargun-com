# Industrial Twin Lab

Industrial Twin Lab is a public research publication in English and Turkish about how digital twins can support isolated, reproducible industrial machine-intelligence experiments. Its central thesis is: **Build machine intelligence in the twin before trusting it in the machine.**

## Why this exists

Industrial AI work can collapse simulation, statistical evidence, engineering judgment, and control authority into one misleading story. This publication separates those concerns. It gives engineers a shared vocabulary, a safety architecture, typed fictional fixtures, and a deterministic concept demonstrator for examining evidence before any intervention is considered.

The problem is not simply selecting a model. It is establishing whether a claim generalizes, what uncertainty and limitations remain, where the evidence came from, and who retains authority over a physical machine.

## Non-goals

Phase 1 is not a commercial product or SaaS workflow. It does not connect to operational technology, ingest customer or production data, train or execute real machine-learning models, provide accounts or a backend, certify safety, or give an automated system control authority.

## Principles

- Twin before intervention.
- Physics before pure correlation.
- Evidence before deployment.
- Local-first operation and isolation by design.
- Human engineering authority remains in command.
- Models and features compete under identical conditions.
- Synthetic evidence is never presented as reality.
- Trust requires evidence, uncertainty, provenance, assumptions, and limitations.

The complete twelve-clause manifesto is published at `/manifesto/`.

## Status and boundaries

Publication status: **Research / Experimental**. The source repository is the public `aserdargun/itl-aserdargun-com` repository. Phase 1 is a static publication and concept demonstrator. The 28 October 2026 editorial review updates the research map and source ledger without changing the runtime or control-authority boundary.

- Implemented: the publication route tree, MDX articles, typed fictional P-101 fixtures, code-native diagrams, deterministic synthetic experiment demonstrator, metadata, crawl files, and static-hosting contract.
- Conceptual: Twin Capsule workflows, evidence-led model evaluation, fault simulation, governed AI Scientist orchestration, cross-asset learning, and reproducible simulation-system packaging.
- Planned: separately designed services for dataset import, experiment execution, registries, simulation, industrial connectors, and fleet learning.

Future runtime services must stay separate from the static publication. Any control-facing capability requires an independent safety design, explicit authorization, plant-specific validation, and human engineering governance.

## Portfolio and companion applications

The 21 September 2026 content review connects ITL to the [aserdargun.com AI Learning System](https://aserdargun.com/) and distinguishes its companion applications:

- ITL: bilingual research publication and authored deterministic experiment fixtures; no real model execution.
- [PDT](https://pdt.aserdargun.com/): separate pump-anatomy teaching exhibit with simplified geometry and synthetic signals.
- [DTR](https://dtr.aserdargun.com/): separate bilingual numerical simulation with independent process/observation/twin layers, candidate review, simulated approval/application, and prediction–outcome comparison; no runtime AI or field connection.

These links describe learning relationships. Models, state, and exports remain application-specific; DTR exports cannot be imported as ITL replays. The English and Turkish editions use identical experiment records. The build checks the Turkish edition in `lib/tr.json` against the English article sources and generates `out/tr/`.

## Local lifecycle

Prerequisites: a current Node.js runtime compatible with Next.js 16 and npm.

### Setup

```bash
npm ci
```

### Run

```bash
npm run dev:codex
```

The project-local development server binds only to `127.0.0.1:4173`.

### Validate

```bash
npm run validate:codex
```

This package script checks formatting, lint, generated Next.js route types, TypeScript, content relationships, unit tests, the static production build, and browser tests. Type generation runs before TypeScript so validation also works without prior build artifacts.

The concept demonstrator supports local JSON export and replay. Every export includes the complete evidence package, untested hypothesis, assumptions, fixed fixture seed, snapshot tick, and explicit semantic versions. Imports are bounded to 100 KB and must exactly match the supported canonical fixture; missing evidence, changed metrics, unsupported versions, and unknown selections are rejected. The check verifies consistency, not authorship or plant validity. All metrics are authored teaching values; there is no model execution, random sampling, or statistical validation.

To run the same browser suite against the published site without starting the local static server:

```bash
PLAYWRIGHT_BASE_URL=https://itl.aserdargun.com npm run test:e2e
```

If port 4173 belongs to another project, run `PLAYWRIGHT_PORT=4183 npm run validate:codex` with an unused port. The browser suite starts and stops its own loopback-only server and never reuses an existing listener. Set `PLAYWRIGHT_OUTPUT_DIR` to store browser artifacts outside the checkout.

External targets use one Playwright worker so the verification suite does not burst-load the production edge.

### Stop

```bash
npm run stop:codex
```

The Stop script is deliberately scoped to port `4173`. It verifies that a listener's working directory is this repository before sending a termination signal, and refuses to stop a foreign process.

To inspect the already-built static export locally, run `npm run start:static`; stop it with the same project-scoped Stop command.

## Azure target

The production site is published through Azure Static Web Apps at `https://itl.aserdargun.com`; its Azure-generated hostname is `https://purple-river-0fe496203.7.azurestaticapps.net`. The prepared `out/` directory is the deployable artifact. `npm run build` verifies that the exported 404 documents match and copies `staticwebapp.config.json` to the output root. The configuration keeps publication directories slash-normalized while serving file assets without a trailing slash, and defines exact publication routes, a true 404 response, security headers, and cache and MIME policies.

## Research and industrial-control disclaimer

Industrial Twin Lab is currently a research and concept-development project. Demonstrations must not be interpreted as validated industrial control or safety systems.
