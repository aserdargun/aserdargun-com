# JEPA Lab

[Try the Turkish lesson](https://aserdargun.com/jpa/?lang=tr) · [English lesson](https://aserdargun.com/jpa/?lang=en) · [Research library](https://aserdargun.com/jpa/?lang=en#papers)

An interactive introduction to Joint Embedding Predictive Architectures. Start with a missing train carriage and work up to a trainable two-parameter model. The website runs locally in the browser with bundled assets. No API key, telemetry, external model inference or robot connection is required.

## Explore the experiments

* [Image](https://aserdargun.com/jpa/?lang=en#image) lets you choose any of 35 patches. A hand-built baseline estimates brightness, red dominance and edge contrast from the available four-connected neighbours. The hidden tile only enters the error calculation. Compare a sky tile with a window.
* [Motion](https://aserdargun.com/jpa/?lang=en#motion) runs gradient descent on 144 synthetic constant-speed sequences. A scalar encoder preserves position and learns a brightness weight. A predictor extrapolates from two encoded frames. A slowly updated target encoder supplies the training objective. Turn on a sudden stop to see low training loss coexist with high test error.
* [Action](https://aserdargun.com/jpa/?lang=en#action) ranks five candidate actions in a bounded, hand-coded world. Change friction and the horizon, execute one step, then replan.

The first quiz uncovers one of three AI-generated scenes. The browser models teach mechanisms. They do not run Meta checkpoints or reproduce benchmark scores. The [primary papers](src/sources.ts) and official implementations are linked alongside their limitations. Source review date is 29 December 2026.

## Local setup

Use Node 22.23.1 and npm. Codex setup runs `npm ci && npx playwright install chromium`.

| Codex action | Command | Result |
| --- | --- | --- |
| Run | `npm run dev:codex` | Starts Vite at http://127.0.0.1:8041/jpa/ |
| Validate | `npm run validate:codex` | Stops the local preview, runs unit tests, strict TypeScript, production build, artifact checks, Playwright and Git whitespace checks |
| Stop | `npm run stop` | Checks ownership with lsof and stops this checkout's listener |

On Linux use `npx playwright install --with-deps chromium` for missing system libraries. The same setup runs in GitHub Actions. The stop helper needs lsof. The interactive pages support keyboard input, including arrow keys in the tile picker. `?lang=en` and `?lang=tr` are explicit entry points. Hash routes work without server rewrites.

## Release

The portfolio hosts this application under `/jpa/` on its existing Azure Static Web App. The JPA workflow validates the source in `apps/jpa`. Run `npm run validate` on a clean tree after committing. The build stamps `dist/release.json` with the latest commit that changed `apps/jpa` and SHA-256 of every public file. A dirty checkout is stamped `local`.

The [portal](../../README.md) carries an explicit copy of the verified `dist/` tree in the top-level `jpa/` directory. Update that copy together with its catalog source revision and dates. The parent site validates this snapshot and deploys it alongside the bilingual diagram and application map. JPA uses the portal deployment credential.

After publication, run `npm run verify:live` from a matching production build. Use `JPA_BASE_URL=https://aserdargun.com/jpa/ npm run test:e2e` for browser checks. Set `EVIDENCE` to an external directory to save screenshots.

## Files

- [Numerical model](src/models.ts) and [tests](tests/models.test.mjs)
- [Lessons](src/Lesson.tsx), [experiments](src/Experiments.tsx), [research and glossary](src/Research.tsx)
- [Research metadata and bilingual annotations](src/sources.ts)
- [Third-party notices](public/licenses.txt). The generated illustrations are included as WebP files.
