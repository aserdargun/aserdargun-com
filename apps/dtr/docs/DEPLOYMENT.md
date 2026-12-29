# DTR yayını

[Kaynak](https://github.com/aserdargun/aserdargun-com/tree/main/apps/dtr) ana deponun `apps/dtr` dizinindedir. [DTR doğrulaması](../../../.github/workflows/dtr-validate.yml) kaynak değişikliklerinde çalışır. [Ana yayın](../../../.github/workflows/azure-static-web-apps-red-tree-06630f303.yml) DTR’yi [aserdargun.com/dtr/](https://aserdargun.com/dtr/) yoluna yerleştirir.

Ana deponun yayındaki sürümünde `apps/dtr` dizininden çalıştırın.

```sh
npm ci
npm run validate
DTR_EXPECTED_SHA="$(git rev-parse HEAD)" npm run verify:live -- https://aserdargun.com/dtr/
```

[`release.json`](https://aserdargun.com/dtr/release.json) ana yayın commit’ini ve son dosyaların SHA-256 özetlerini içerir. [Uygulama kaydı](https://aserdargun.com/dtr/portfolio-deployment.json) dizinin son kaynak sürümünü gösterir. Paylaşılan derleme aracı, HTML içindeki yolları değiştirdikten sonra dosya özetlerini yeniden hesaplar.

Eski `dtr.aserdargun.com` adresinin yönlendirmesini [ayrı bakım iş akışı](../../../.github/workflows/legacy-addresses.yml) yayımlar. [Cloudflare kopyası](../../../cloudflare/README.md) aynı derlemeden güncellenir. Geri dönüş için ana depoda değişikliği geri alıp yayını ve dosya özetlerini yeniden doğrulayın.
