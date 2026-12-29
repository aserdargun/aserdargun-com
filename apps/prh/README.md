# PRH Lab · Platonik Temsil Teoremi

[Türkçe](https://aserdargun.com/prh/?lang=tr) · [English](https://aserdargun.com/prh/?lang=en) · [JEPA Lab](../jpa/)

İki JEPA aynı dünya durumlarını farklı ortamlarda gördüğünde haritaları hangi koşullarda hizalanır?
[Teorem 1 ve Önerme 1](https://arxiv.org/pdf/2610.39302#page=3) ile başlayın.
Halka deneyinde iki sahne dönüşümü belirler. Diğer altı sahne hatayı ölçer.
Aynalama, farklı pozitif çiftler ve kaybolan spektral boşluğu ayrı ayrı deneyin.

The [alignment experiment](https://aserdargun.com/prh/?lang=en#alignment) computes a closed-form solution on an eight-state cycle with whitening. The orthogonal fit uses two anchors. Six remaining states test it. No network is trained.
The [2024 hypothesis](https://proceedings.mlr.press/v235/huh24a.html) supplies background.
A separate hand-coded object set shows how neighbour overlap and linear CKA behave under reweighting and shuffling. These scores do not establish the theorem or universal convergence.

## Local validation

Use the Node version in .nvmrc. Run these commands from apps/prh in the monorepo.

```sh
npm ci
npx playwright install chromium
npm run validate
npm run dev
```

The shared teaching UI and browser checks live in [packages/lab-ui](../../packages/lab-ui/).
Both lessons use the original [JEPA styles](../jpa/src/style.css). Run npm ci again after changing the shared package.
The illustration is generated for this lesson. See [third-party notices](public/licenses.txt).

To check a published build, run `LAB_BASE_URL=https://aserdargun.com/prh/ npm run test:e2e`.
