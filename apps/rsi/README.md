# RSI Lab · Özyinelemeli Kendini Geliştirme

[Türkçe](https://aserdargun.com/rsi/?lang=tr) · [English](https://aserdargun.com/rsi/?lang=en)

Önce bir eşik seçerek bilyeleri ayırın. Sonra bir sonraki adayları üreten yöntemi değiştirmeyi deneyin. Son deneyde bozuk bir ölçere göre ayarlanan eşiği kilitleyin ve farklı bir ölçüm düzeneğinde sınayın.

The [search experiment](https://aserdargun.com/rsi/?lang=en#recursive) compares fixed and adaptive generators over 4 rounds with 4 proposals each. The selected stride changes the next generator. The outer rule stays fixed. The [holdout exercise](https://aserdargun.com/rsi/?lang=en#review) uses a separate calibration problem and deterministic examples. Replays reuse the same test data. The lab performs no code generation, model training or remote execution.

See [STOP](https://arxiv.org/abs/2310.02304), [Darwin Godel Machine](https://arxiv.org/abs/2505.22954) and [Generalization in Adaptive Data Analysis and Holdout Reuse](https://arxiv.org/abs/1506.02629) for the research context.

## Local validation

Use the Node version in .nvmrc. Run these commands from apps/rsi in the monorepo.

```sh
npm ci
npx playwright install chromium
npm run validate
npm run dev
```

The shared teaching UI and browser checks live in [packages/lab-ui](../../packages/lab-ui/).
Both lessons use the original [JEPA styles](../jpa/src/style.css). Run npm ci again after changing the shared package.
The illustration is generated for this lesson. See [third-party notices](public/licenses.txt).

To check a published build, run `LAB_BASE_URL=https://aserdargun.com/rsi/ npm run test:e2e`.
