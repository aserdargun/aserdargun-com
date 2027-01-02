# BLD Lab · Blood Programlama Dili

[Türkçe](https://aserdargun.com/bld/?lang=tr) · [English](https://aserdargun.com/bld/?lang=en) · [POL](../pol/)

Bir tramvay bileti 09.00’da alınır ve 09.30’da geçerliliğini yitirir.
[İlk deneyde](https://aserdargun.com/bld/?lang=tr#minutes) geçen süreyi ve karşılaştırma işaretini değiştir.
[Sahiplik](https://aserdargun.com/bld/?lang=tr#ownership) bölümünde metni oku, değiştir, devret veya kopyala.
[Etkiler](https://aserdargun.com/bld/?lang=tr#effects) bölümünde aynı işlevi iki sabit saatle sına.
[Son deneyde](https://aserdargun.com/bld/?lang=tr#tests) 29 ve 31’in kaçırdığı hatayı 30 ile bul.

The [official project](https://blood-lang.org/) is in early pre-alpha. The lesson uses
[Blood 0.0.30](https://github.com/anomalyco/blood/releases/tag/v0.0.30).
The browser renders complete test files and models their results. It compiles no user code.
The tram and ticket are a fictional example. The illustration was generated for this lesson.

## Try a program

With Blood 0.0.30 installed, run `blood new tram` and enter the package with `cd tram`.
Use **Download** in any experiment. Put `ticket_tests.blood` next to `main.blood`.
Replace that same file to try another selection. Run `blood test ticket_tests.blood`.

- **passed** means the selected assertions hold. Omitting the boundary can hide an error.
- **failed** means an assertion failed in the running test.
- **refused** means the program failed a check before execution. Look for
  `use_after_move` or `service_wiring` and compare the highlighted lines.

## Validate the lesson

Use the Node.js version in .nvmrc. From apps/bld run

```sh
npm ci
npx playwright install chromium
npm run validate
npm run dev
```

To check the published lesson through the shared navigation, run
`LAB_BASE_URL=https://aserdargun.com/bld/ npm run test:e2e`.

The lesson uses [lab-ui](../../packages/lab-ui/) and [JEPA styles](../jpa/src/style.css).
Reinstall after changing lab-ui. See the [third-party notices](public/licenses.txt).

## Reproduce the compiler checks

Run `npm run verify:blood` with Blood 0.0.30 on PATH or set BLOOD_BIN to its absolute path.
This creates a temporary tram package, disables verdict caching and runs each distinct file
with the Blood test runner. It checks successful tests, expected assertion failures and the
specific compiler diagnostic on rejected programs. It removes the temporary package on exit.

[The recorded check](tests/blood-check.json) binds the exact sources and expected verdicts
to a single digest. The 140 files include all 61 whole minutes with both operators, the remaining
eight combinations with multiple assertions, four ownership modes and six clock configurations.
After reviewing intentional changes, use `npm run verify:blood -- --record` to refresh the record.
Regular CI checks that digest without downloading the compiler.
