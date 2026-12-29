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
A push to `main` that changes an app or its deployment workflow runs the
corresponding checks and publishes only that app's verified output. Each Azure
target keeps its own domain, token and deployment queue. The AGR workflow
also builds the archive API. CTM runs its scientific and browser checks without
publishing a site. JPA runs its own checks, then ships in the portal as a
[pinned snapshot](../README.md#jepa-lab-under-jpa).

## Source and deployment index

The import column links to each original repository's last default-branch
commit before the move. These commits are retained as parents in Git history.
To inspect earlier versions, open that commit or use
`git log <import-sha> -- <original-path>` in a full clone. The ARL development
branch and USL version tag are preserved under `refs/tags/import/`.

| Application | Website | Workflow | Import |
| --- | --- | --- | --- |
| [ADP · ADP — Model Adaptation Laboratory](adp/) | [adp.aserdargun.com](https://adp.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-adp-aserdargun-com.yml) | [`4c06e2106`](https://github.com/aserdargun/aserdargun-com/commit/4c06e210628a3cf076057ef4c2f38b95e49b60a8) |
| [AGR · Agora](agr/) | [agr.aserdargun.com](https://agr.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-agr-aserdargun-com.yml) | [`37a9dd70c`](https://github.com/aserdargun/aserdargun-com/commit/37a9dd70c40ef21ec058d99c5ba37d49404e51fc) |
| [AIA · AI Ecosystem Atlas](aia/) | [aia.aserdargun.com](https://aia.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-aia-aserdargun-com.yml) | [`79b956bee`](https://github.com/aserdargun/aserdargun-com/commit/79b956bee9235842916d6f286f9e694e6f23acda) |
| [ANT · ANT — Ant Colony Intelligence Laboratory](ant/) | [ant.aserdargun.com](https://ant.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-ant-aserdargun-com.yml) | [`fc249f3e4`](https://github.com/aserdargun/aserdargun-com/commit/fc249f3e48a2a5c9bb55c9e773ca812b00a5dd05) |
| [ARL · ARL — Agent Runtime Laboratory](arl/) | [arl.aserdargun.com](https://arl.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-arl-aserdargun-com.yml) | [`d1bf7143c`](https://github.com/aserdargun/aserdargun-com/commit/d1bf7143cf1800cf5b264dc018407bac6199a8f8) |
| [BEE · BEE — Honey Bee Collective Intelligence Laboratory](bee/) | [bee.aserdargun.com](https://bee.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-bee-aserdargun-com.yml) | [`d9dac344b`](https://github.com/aserdargun/aserdargun-com/commit/d9dac344b47196e681c8779988092332b6a7bf24) |
| [CLD · Cloud Provider Cost Comparison](cld/) | [cld.aserdargun.com](https://cld.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-cld-aserdargun-com.yml) | [`2b21b7de2`](https://github.com/aserdargun/aserdargun-com/commit/2b21b7de2ba2879f5d756e3abc6b860050969dcc) |
| [CPU · CPU Atlas — RISC-V Processor Architecture](cpu/) | [cpu.aserdargun.com](https://cpu.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-cpu-aserdargun-com.yml) | [`c7952b685`](https://github.com/aserdargun/aserdargun-com/commit/c7952b685fa4e0a5b15c025efda899e05745a8a2) |
| [CTM · Cell to Mind](ctm/) | Local only | [Validate](../.github/workflows/ctm-ci.yml) | [`d85eeff98`](https://github.com/aserdargun/aserdargun-com/commit/d85eeff985af609776b3e05b08bf40aacca9ea21) |
| [CTX · Context & Knowledge Engineering](ctx/) | [ctx.aserdargun.com](https://ctx.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-ctx-aserdargun-com.yml) | [`6b790191c`](https://github.com/aserdargun/aserdargun-com/commit/6b790191c936004718269512471caa963b217679) |
| [CUL · CUL — Computer Use Laboratory](cul/) | [cul.aserdargun.com](https://cul.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-cul-aserdargun-com.yml) | [`a3cd5b6ea`](https://github.com/aserdargun/aserdargun-com/commit/a3cd5b6eae327f1d31a9808d46dba08e9ba04977) |
| [CVL · CVL — Computer Vision Laboratory](cvl/) | [cvl.aserdargun.com](https://cvl.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-cvl-aserdargun-com.yml) | [`35443f1fa`](https://github.com/aserdargun/aserdargun-com/commit/35443f1fa6b2852adc0ab60a6f0c8be55b2647d6) |
| [DCL · Deployment Choice Laboratory](dcl/) | [dcl.aserdargun.com](https://dcl.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-dcl-aserdargun-com.yml) | [`e37ed9a9e`](https://github.com/aserdargun/aserdargun-com/commit/e37ed9a9efacb3d8c3ed4feffeeb5fee421eca34) |
| [DPL · DPL — Decision Plane Laboratory](dpl/) | [dpl.aserdargun.com](https://dpl.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-dpl-aserdargun-com.yml) | [`fa7123bc3`](https://github.com/aserdargun/aserdargun-com/commit/fa7123bc342223287a8e4be23d98e762c7a34669) |
| [ENG · Open Humanoid Engineering](eng/) | [eng.aserdargun.com](https://eng.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-eng-aserdargun-com.yml) | [`f6b5b5265`](https://github.com/aserdargun/aserdargun-com/commit/f6b5b526597aef346692242b82b3e6de7bb6c808) |
| [EVL · AI Evaluation & Reliability Lab](evl/) | [evl.aserdargun.com](https://evl.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-evl-aserdargun-com.yml) | [`d0284ed3f`](https://github.com/aserdargun/aserdargun-com/commit/d0284ed3f3bf8cce8c23e9ca5409cf27bc0d251b) |
| [GEX · GPU Execution Explorer](gex/) | [gex.aserdargun.com](https://gex.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-gex-aserdargun-com.yml) | [`40359ed76`](https://github.com/aserdargun/aserdargun-com/commit/40359ed763989d6660af71d5817fc1a28d02696f) |
| [GPU · GPU Kernel Engineering — Kernel Atlas](gpu/) | [gpu.aserdargun.com](https://gpu.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-gpu-aserdargun-com.yml) | [`9e6d3e9d2`](https://github.com/aserdargun/aserdargun-com/commit/9e6d3e9d2bd27205fb9c4131872347cfa7637a59) |
| [HEX · Humanoid Engineering Explorer](hex/) | [hex.aserdargun.com](https://hex.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-hex-aserdargun-com.yml) | [`d2150bdeb`](https://github.com/aserdargun/aserdargun-com/commit/d2150bdebe7d4690c289039e6db03dfac463e810) |
| [HNS · Harness Engineering Observatory](hns/) | [hns.aserdargun.com](https://hns.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-hns-aserdargun-com.yml) | [`999a9f0c3`](https://github.com/aserdargun/aserdargun-com/commit/999a9f0c3217515a9d90d309db8778d35eb34785) |
| [ILM · ILMEK — A World Rewoven](ilm/) | [ilm.aserdargun.com](https://ilm.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-ilm-aserdargun-com.yml) | [`ae237cf81`](https://github.com/aserdargun/aserdargun-com/commit/ae237cf819e314d037e603b63d8aeb1aec094887) |
| [ITL · Industrial Twin Lab](itl/) | [itl.aserdargun.com](https://itl.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-itl-aserdargun-com.yml) | [`20e032389`](https://github.com/aserdargun/aserdargun-com/commit/20e032389eb04ef40c6904340ae8d0c0d6a9b7bc) |
| [JPA · JEPA Lab](jpa/) | [aserdargun.com/jpa](https://aserdargun.com/jpa/) | [Validate](../.github/workflows/jpa-validate.yml) | [`bab4c51de`](https://github.com/aserdargun/aserdargun-com/commit/bab4c51deb6e440bb9ac96a49bd3d1444e5464ad) |
| [LCL · Local Compute Lab](lcl/) | [lcl.aserdargun.com](https://lcl.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-lcl-aserdargun-com.yml) | [`8c36b3d9a`](https://github.com/aserdargun/aserdargun-com/commit/8c36b3d9a7c056d742efaab8749da164b6981873) |
| [LLM · LLM Runtime & Serving Atlas](llm/) | [llm.aserdargun.com](https://llm.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-llm-aserdargun-com.yml) | [`c30e80968`](https://github.com/aserdargun/aserdargun-com/commit/c30e8096856409145e97610a77bd60c67b43574c) |
| [MEM · MEM — Agent Memory Laboratory](mem/) | [mem.aserdargun.com](https://mem.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-mem-aserdargun-com.yml) | [`cbd101ff5`](https://github.com/aserdargun/aserdargun-com/commit/cbd101ff5e52340ddff4864b0addcd3036052376) |
| [PDT · P-101 Interactive Digital Twin](pdt/) | [pdt.aserdargun.com](https://pdt.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-pdt-aserdargun-com.yml) | [`a2b23db6f`](https://github.com/aserdargun/aserdargun-com/commit/a2b23db6f999259bd3e89e9ee946519092f4c04f) |
| [POL · POL — Programming Languages](pol/) | [pol.aserdargun.com](https://pol.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-pol-aserdargun-com.yml) | [`8fd79917b`](https://github.com/aserdargun/aserdargun-com/commit/8fd79917bd2b1d26c0256e97da67c1d7c0b523f1) |
| [RTX · RTX Spark Atlas — N1X 128 GB](rtx/) | [rtx.aserdargun.com](https://rtx.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-rtx-aserdargun-com.yml) | [`69e9c818c`](https://github.com/aserdargun/aserdargun-com/commit/69e9c818c9ef5587e4c37191bdf934ebcb23d162) |
| [SEC · AI Systems Security Observatory](sec/) | [sec.aserdargun.com](https://sec.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-sec-aserdargun-com.yml) | [`91336f0d5`](https://github.com/aserdargun/aserdargun-com/commit/91336f0d5484025200573599ef58b7ae9e593a1b) |
| [SWI · SWI — Swarm Intelligence](swi/) | [swi.aserdargun.com](https://swi.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-swi-aserdargun-com.yml) | [`f2526e997`](https://github.com/aserdargun/aserdargun-com/commit/f2526e9970b2fce00ee83156d5c30015cb7b395f) |
| [TFL · TFL — Token Flow Laboratory](tfl/) | [tfl.aserdargun.com](https://tfl.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-tfl-aserdargun-com.yml) | [`7ffdaaf30`](https://github.com/aserdargun/aserdargun-com/commit/7ffdaaf3066edf8b96e68c9c7d4ef456af2fd23b) |
| [USL · Unsloth Studio Learning Atlas](usl/) | [usl.aserdargun.com](https://usl.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-usl-aserdargun-com.yml) | [`875f24bda`](https://github.com/aserdargun/aserdargun-com/commit/875f24bda176bfa9b994f44559eca6bd8e323ae1) |
| [VIS · Computer Vision Knowledge Bank](vis/) | [vis.aserdargun.com](https://vis.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-vis-aserdargun-com.yml) | [`7012f9585`](https://github.com/aserdargun/aserdargun-com/commit/7012f958573d9f0870e467a429e7f322ba6b59f9) |
| [WFM · World Models Atlas](wfm/) | [wfm.aserdargun.com](https://wfm.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-wfm-aserdargun-com.yml) | [`5a9de340e`](https://github.com/aserdargun/aserdargun-com/commit/5a9de340e6176f8a3ae1b40a462eb7535014ce2b) |
| [WML · World Model Laboratory](wml/) | [wml.aserdargun.com](https://wml.aserdargun.com/) | [Deploy](../.github/workflows/deploy-swa-wml-aserdargun-com.yml) | [`d914a8b3b`](https://github.com/aserdargun/aserdargun-com/commit/d914a8b3b1a9d6d169c8211f3501862ab4a5cfcc) |

## Release verification

Each successful upload includes `/portfolio-deployment.json`. The marker binds
the public host to an app code, repository, commit and GitHub Actions run.
For a release, compare that file on the application domain and Azure hostname
with the successful workflow, then record the SHA and release date in
`data/living-system.json`. Run `npm run generate:site` at the root. The
catalog refresh alone leaves app deployments untouched. The weekly verifier
uses each application's workflow separately, so another application's release
cannot replace its evidence.
