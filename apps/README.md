# Applications

Open a directory below to find its source, lockfile, tests, documentation and
license. Each application keeps its own dependencies. Install them inside that
directory. The portal itself lives at the repository root.

For example, to run the CTX application locally, use Node.js 22 and run

```sh
cd apps/ctx
npm ci
npm run dev
```

Use the install flags and Node version in the linked workflow for other apps.
Run one local preview at a time when projects use the same port.
The active workflows live in the root [workflows directory](../.github/workflows).
App-specific workflows validate the source and standalone build.
The [portal workflow](../.github/workflows/azure-static-web-apps-red-tree-06630f303.yml)
publishes all catalog applications as one deployment, including AGR's archive API.
CTM runs its checks without publication. JPA ships as a
[pinned snapshot](../README.md#jepa-lab-under-jpa).

## Shared portfolio navigation

Each public app uses the same home link, searchable directory,
language selector and icon in the composed export. The home link follows the
current language. The apps retain their own models, diagrams and controls.
[The export step](../tools/portfolio/interface.mjs) mounts these elements after
rebasing URLs and before calculating release hashes. JPA's original snapshot
is verified before the export copy is adapted. CTM keeps a local header and
does not appear in the public directory.

Edit [locale routes](../tools/application-links.mjs), the bilingual titles in
[the catalog](../data/living-system.json) and [icon paths](../tools/application-ui.mjs)
at their source. Run `npm run generate:site` at the repository root. After an
icon edit, install ITL's locked dependencies and run
`node tools/application-ui.mjs --png` to rebuild the 180 px touch icons.

ENG and ITL have parallel English and Turkish documents. The [publication
translator](../packages/publication/translate.mjs) stops the build when new
copy lacks a translation. POL's Turkish edition uses the same programs,
expected outputs and sources as the English edition. Its tests check both
the interface and the linked reading material.

To exercise the integrated site, run these commands from the repository root
with Node.js 22 and the Playwright Chromium browser installed. The first
command installs each application's dependencies and builds all unpinned exports.
After a single app changes, pass its code to `build` to reuse the other exports.

```sh
node tools/portfolio-build.mjs build
node tools/portfolio-build.mjs compose
npm ci --prefix tools/live-apps
npm --prefix tools/live-apps run test:preview
npm run preview:portfolio
```

Open [the preview](http://127.0.0.1:4191/tr/applications/) on the same computer.
It serves only the composed files and an empty AGR archive for local checks.
Run `compose` again after root deployment tests regenerate the portal output.

## New lessons

| Source | Live lesson | Validation |
| --- | --- | --- |
| [PRH · Platonic Representation Theorem](prh/) | [aserdargun.com/prh](https://aserdargun.com/prh/) | [Validate](../.github/workflows/learning-labs.yml) |
| [BLD · Blood Programming Language](bld/) | [aserdargun.com/bld](https://aserdargun.com/bld/) | [Validate](../.github/workflows/learning-labs.yml) |
| [RSI · Recursive Self-Improvement](rsi/) | [aserdargun.com/rsi](https://aserdargun.com/rsi/) | [Validate](../.github/workflows/learning-labs.yml) |
| [DGM · Darwin Gödel Machine](dgm/) | [aserdargun.com/dgm](https://aserdargun.com/dgm/) | [Validate](../.github/workflows/learning-labs.yml) |
| [AUD · Audio Intelligence Lab](aud/) | [aserdargun.com/aud](https://aserdargun.com/aud/) | [Validate](../.github/workflows/learning-labs.yml) |
| [DLM · Diffusion Language Models Lab](dlm/) | [aserdargun.com/dlm](https://aserdargun.com/dlm/) | [Validate](../.github/workflows/learning-labs.yml) |
| [TSF · Time Series Foundation Models Lab](tsf/) | [aserdargun.com/tsf](https://aserdargun.com/tsf/) | [Validate](../.github/workflows/learning-labs.yml) |
| [VLA · Vision-Language-Action Lab](vla/) | [aserdargun.com/vla](https://aserdargun.com/vla/) | [Validate](../.github/workflows/learning-labs.yml) |
| [LHA · Long-Horizon Agents Lab](lha/) | [aserdargun.com/lha](https://aserdargun.com/lha/) | [Validate](../.github/workflows/learning-labs.yml) |
| [RLV · Reinforcement Learning with Verifiable Rewards](rlv/) | [aserdargun.com/rlv](https://aserdargun.com/rlv/) | [Validate](../.github/workflows/learning-labs.yml) |

These applications started in the monorepo. PRH, BLD, RSI, DGM and RLV share
[the lesson UI](../packages/lab-ui/). TSF uses the P-101 experiment layout.
LHA uses the shared language checks and its own three-shift simulation.

## Source and deployment index

The import column links to each original repository's last default-branch
commit before the move. These commits are retained as parents in Git history.
To inspect earlier versions, open that commit or use
`git log <import-sha> -- <original-path>` in a full clone. The ARL development
branch and USL version tag are preserved under `refs/tags/import/`.

| Application | Website | Workflow | Import |
| --- | --- | --- | --- |
| [ADP · ADP — Model Adaptation Laboratory](adp/) | [aserdargun.com/adp](https://aserdargun.com/adp/) | [Validate](../.github/workflows/adp-standalone.yml) | [`4c06e2106`](https://github.com/aserdargun/aserdargun-com/commit/4c06e210628a3cf076057ef4c2f38b95e49b60a8) |
| [AGR · Agora](agr/) | [aserdargun.com/agr](https://aserdargun.com/agr/) | [Validate](../.github/workflows/agr-standalone.yml) | [`37a9dd70c`](https://github.com/aserdargun/aserdargun-com/commit/37a9dd70c40ef21ec058d99c5ba37d49404e51fc) |
| [AIA · AI Ecosystem Atlas](aia/) | [aserdargun.com/aia](https://aserdargun.com/aia/) | [Validate](../.github/workflows/aia-standalone.yml) | [`79b956bee`](https://github.com/aserdargun/aserdargun-com/commit/79b956bee9235842916d6f286f9e694e6f23acda) |
| [ANT · ANT — Ant Colony Intelligence Laboratory](ant/) | [aserdargun.com/ant](https://aserdargun.com/ant/) | [Validate](../.github/workflows/ant-standalone.yml) | [`fc249f3e4`](https://github.com/aserdargun/aserdargun-com/commit/fc249f3e48a2a5c9bb55c9e773ca812b00a5dd05) |
| [AOS · Agent Operating System](aos/) | [aserdargun.com/aos](https://aserdargun.com/aos/) | [Validate](../.github/workflows/aos-validate.yml) | [`0e7f753da`](https://github.com/aserdargun/aserdargun-com/commit/0e7f753dac501617e6181a8582bcd46146090a21) |
| [ARL · ARL — Agent Runtime Laboratory](arl/) | [aserdargun.com/arl](https://aserdargun.com/arl/) | [Validate](../.github/workflows/arl-standalone.yml) | [`d1bf7143c`](https://github.com/aserdargun/aserdargun-com/commit/d1bf7143cf1800cf5b264dc018407bac6199a8f8) |
| [BEE · BEE — Honey Bee Collective Intelligence Laboratory](bee/) | [aserdargun.com/bee](https://aserdargun.com/bee/) | [Validate](../.github/workflows/bee-standalone.yml) | [`d9dac344b`](https://github.com/aserdargun/aserdargun-com/commit/d9dac344b47196e681c8779988092332b6a7bf24) |
| [CLD · Cloud Provider Cost Comparison](cld/) | [aserdargun.com/cld](https://aserdargun.com/cld/) | [Validate](../.github/workflows/cld-standalone.yml) | [`2b21b7de2`](https://github.com/aserdargun/aserdargun-com/commit/2b21b7de2ba2879f5d756e3abc6b860050969dcc) |
| [CPU · CPU Atlas — RISC-V Processor Architecture](cpu/) | [aserdargun.com/cpu](https://aserdargun.com/cpu/) | [Validate](../.github/workflows/cpu-standalone.yml) | [`c7952b685`](https://github.com/aserdargun/aserdargun-com/commit/c7952b685fa4e0a5b15c025efda899e05745a8a2) |
| [CTM · Cell to Mind](ctm/) | Local only | [Validate](../.github/workflows/ctm-ci.yml) | [`d85eeff98`](https://github.com/aserdargun/aserdargun-com/commit/d85eeff985af609776b3e05b08bf40aacca9ea21) |
| [CTX · Context & Knowledge Engineering](ctx/) | [aserdargun.com/ctx](https://aserdargun.com/ctx/) | [Validate](../.github/workflows/ctx-standalone.yml) | [`6b790191c`](https://github.com/aserdargun/aserdargun-com/commit/6b790191c936004718269512471caa963b217679) |
| [CUL · CUL — Computer Use Laboratory](cul/) | [aserdargun.com/cul](https://aserdargun.com/cul/) | [Validate](../.github/workflows/cul-standalone.yml) | [`a3cd5b6ea`](https://github.com/aserdargun/aserdargun-com/commit/a3cd5b6eae327f1d31a9808d46dba08e9ba04977) |
| [CVL · CVL — Computer Vision Laboratory](cvl/) | [aserdargun.com/cvl](https://aserdargun.com/cvl/) | [Validate](../.github/workflows/cvl-standalone.yml) | [`35443f1fa`](https://github.com/aserdargun/aserdargun-com/commit/35443f1fa6b2852adc0ab60a6f0c8be55b2647d6) |
| [DCL · Deployment Choice Laboratory](dcl/) | [aserdargun.com/dcl](https://aserdargun.com/dcl/) | [Validate](../.github/workflows/dcl-standalone.yml) | [`e37ed9a9e`](https://github.com/aserdargun/aserdargun-com/commit/e37ed9a9efacb3d8c3ed4feffeeb5fee421eca34) |
| [DPL · DPL — Decision Plane Laboratory](dpl/) | [aserdargun.com/dpl](https://aserdargun.com/dpl/) | [Validate](../.github/workflows/dpl-standalone.yml) | [`fa7123bc3`](https://github.com/aserdargun/aserdargun-com/commit/fa7123bc342223287a8e4be23d98e762c7a34669) |
| [DTR · Digital Triplet Laboratory](dtr/) | [aserdargun.com/dtr](https://aserdargun.com/dtr/) | [Validate](../.github/workflows/dtr-validate.yml) | [`774f215cb`](https://github.com/aserdargun/aserdargun-com/commit/774f215cb86339ca5f2daad4fc3714aac12c6fb7) |
| [ENG · Open Humanoid Engineering](eng/) | [aserdargun.com/eng](https://aserdargun.com/eng/) | [Validate](../.github/workflows/eng-standalone.yml) | [`f6b5b5265`](https://github.com/aserdargun/aserdargun-com/commit/f6b5b526597aef346692242b82b3e6de7bb6c808) |
| [EVL · AI Evaluation & Reliability Lab](evl/) | [aserdargun.com/evl](https://aserdargun.com/evl/) | [Validate](../.github/workflows/evl-standalone.yml) | [`d0284ed3f`](https://github.com/aserdargun/aserdargun-com/commit/d0284ed3f3bf8cce8c23e9ca5409cf27bc0d251b) |
| [GEX · GPU Execution Explorer](gex/) | [aserdargun.com/gex](https://aserdargun.com/gex/) | [Validate](../.github/workflows/gex-standalone.yml) | [`40359ed76`](https://github.com/aserdargun/aserdargun-com/commit/40359ed763989d6660af71d5817fc1a28d02696f) |
| [GPU · GPU Kernel Engineering — Kernel Atlas](gpu/) | [aserdargun.com/gpu](https://aserdargun.com/gpu/) | [Validate](../.github/workflows/gpu-standalone.yml) | [`9e6d3e9d2`](https://github.com/aserdargun/aserdargun-com/commit/9e6d3e9d2bd27205fb9c4131872347cfa7637a59) |
| [HEX · Humanoid Engineering Explorer](hex/) | [aserdargun.com/hex](https://aserdargun.com/hex/) | [Validate](../.github/workflows/hex-standalone.yml) | [`d2150bdeb`](https://github.com/aserdargun/aserdargun-com/commit/d2150bdebe7d4690c289039e6db03dfac463e810) |
| [HNS · Harness Engineering Observatory](hns/) | [aserdargun.com/hns](https://aserdargun.com/hns/) | [Validate](../.github/workflows/hns-standalone.yml) | [`999a9f0c3`](https://github.com/aserdargun/aserdargun-com/commit/999a9f0c3217515a9d90d309db8778d35eb34785) |
| [ILM · ILMEK — A World Rewoven](ilm/) | [aserdargun.com/ilm](https://aserdargun.com/ilm/) | [Validate](../.github/workflows/ilm-standalone.yml) | [`ae237cf81`](https://github.com/aserdargun/aserdargun-com/commit/ae237cf819e314d037e603b63d8aeb1aec094887) |
| [ITL · Industrial Twin Lab](itl/) | [aserdargun.com/itl](https://aserdargun.com/itl/) | [Validate](../.github/workflows/itl-standalone.yml) | [`20e032389`](https://github.com/aserdargun/aserdargun-com/commit/20e032389eb04ef40c6904340ae8d0c0d6a9b7bc) |
| [JPA · JEPA Lab](jpa/) | [aserdargun.com/jpa](https://aserdargun.com/jpa/) | [Validate](../.github/workflows/jpa-validate.yml) | [`bab4c51de`](https://github.com/aserdargun/aserdargun-com/commit/bab4c51deb6e440bb9ac96a49bd3d1444e5464ad) |
| [LCL · Local Compute Lab](lcl/) | [aserdargun.com/lcl](https://aserdargun.com/lcl/) | [Validate](../.github/workflows/lcl-standalone.yml) | [`8c36b3d9a`](https://github.com/aserdargun/aserdargun-com/commit/8c36b3d9a7c056d742efaab8749da164b6981873) |
| [LLM · LLM Runtime & Serving Atlas](llm/) | [aserdargun.com/llm](https://aserdargun.com/llm/) | [Validate](../.github/workflows/llm-standalone.yml) | [`c30e80968`](https://github.com/aserdargun/aserdargun-com/commit/c30e8096856409145e97610a77bd60c67b43574c) |
| [MEM · MEM — Agent Memory Laboratory](mem/) | [aserdargun.com/mem](https://aserdargun.com/mem/) | [Validate](../.github/workflows/mem-standalone.yml) | [`cbd101ff5`](https://github.com/aserdargun/aserdargun-com/commit/cbd101ff5e52340ddff4864b0addcd3036052376) |
| [PDT · P-101 Interactive Digital Twin](pdt/) | [aserdargun.com/pdt](https://aserdargun.com/pdt/) | [Validate](../.github/workflows/pdt-standalone.yml) | [`a2b23db6f`](https://github.com/aserdargun/aserdargun-com/commit/a2b23db6f999259bd3e89e9ee946519092f4c04f) |
| [POL · POL — Programming Languages](pol/) | [aserdargun.com/pol](https://aserdargun.com/pol/) | [Validate](../.github/workflows/pol-standalone.yml) | [`8fd79917b`](https://github.com/aserdargun/aserdargun-com/commit/8fd79917bd2b1d26c0256e97da67c1d7c0b523f1) |
| [RTX · RTX Spark Atlas — N1X 128 GB](rtx/) | [aserdargun.com/rtx](https://aserdargun.com/rtx/) | [Validate](../.github/workflows/rtx-standalone.yml) | [`69e9c818c`](https://github.com/aserdargun/aserdargun-com/commit/69e9c818c9ef5587e4c37191bdf934ebcb23d162) |
| [SEC · AI Systems Security Observatory](sec/) | [aserdargun.com/sec](https://aserdargun.com/sec/) | [Validate](../.github/workflows/sec-standalone.yml) | [`91336f0d5`](https://github.com/aserdargun/aserdargun-com/commit/91336f0d5484025200573599ef58b7ae9e593a1b) |
| [SWI · SWI — Swarm Intelligence](swi/) | [aserdargun.com/swi](https://aserdargun.com/swi/) | [Validate](../.github/workflows/swi-standalone.yml) | [`f2526e997`](https://github.com/aserdargun/aserdargun-com/commit/f2526e9970b2fce00ee83156d5c30015cb7b395f) |
| [TFL · TFL — Token Flow Laboratory](tfl/) | [aserdargun.com/tfl](https://aserdargun.com/tfl/) | [Validate](../.github/workflows/tfl-standalone.yml) | [`7ffdaaf30`](https://github.com/aserdargun/aserdargun-com/commit/7ffdaaf3066edf8b96e68c9c7d4ef456af2fd23b) |
| [USL · Unsloth Studio Learning Atlas](usl/) | [aserdargun.com/usl](https://aserdargun.com/usl/) | [Validate](../.github/workflows/usl-standalone.yml) | [`875f24bda`](https://github.com/aserdargun/aserdargun-com/commit/875f24bda176bfa9b994f44559eca6bd8e323ae1) |
| [VIS · Computer Vision Knowledge Bank](vis/) | [aserdargun.com/vis](https://aserdargun.com/vis/) | [Validate](../.github/workflows/vis-standalone.yml) | [`7012f9585`](https://github.com/aserdargun/aserdargun-com/commit/7012f958573d9f0870e467a429e7f322ba6b59f9) |
| [WFM · World Models Atlas](wfm/) | [aserdargun.com/wfm](https://aserdargun.com/wfm/) | [Validate](../.github/workflows/wfm-standalone.yml) | [`5a9de340e`](https://github.com/aserdargun/aserdargun-com/commit/5a9de340e6176f8a3ae1b40a462eb7535014ce2b) |
| [WML · World Model Laboratory](wml/) | [aserdargun.com/wml](https://aserdargun.com/wml/) | [Validate](../.github/workflows/wml-standalone.yml) | [`d914a8b3b`](https://github.com/aserdargun/aserdargun-com/commit/d914a8b3b1a9d6d169c8211f3501862ab4a5cfcc) |

## Release verification

Each built app has a `/<code>/portfolio-deployment.json` with the latest source
commit affecting its directory, a file inventory digest and an entry page hash.
The portal's `/portfolio-release.json` binds these records to one Actions run.
JPA retains its separate `/jpa/release.json` snapshot marker.
The [portal workflow](../.github/workflows/azure-static-web-apps-red-tree-06630f303.yml)
updates release records automatically before upload and checks every published
revision and entry page on Azure and Cloudflare. To reproduce the catalog from
committed sources, run `npm run sync:catalog` in a full checkout. Run
`npm run verify:applications` from the repository root for an independent live audit.
