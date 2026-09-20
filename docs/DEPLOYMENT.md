# DTR yayın yapılandırması

- GitHub: https://github.com/aserdargun/dtr-aserdargun-com (private), `main`.
- Azure: `aserdargun subscription 4`, `a78f5745-b16b-415a-aaf9-9cfd5d19c6a3`.
- Resource group: `rg-dtr-aserdargun-com`.
- Static Web App: `swa-dtr-aserdargun-com`, Free, West Europe.
- Azure adresi: https://yellow-plant-0cace2203.2.azurestaticapps.net
- Özel alan adı: https://dtr.aserdargun.com
- Tek yayın hattı: `.github/workflows/deploy-swa-dtr-aserdargun-com.yml`.
- Gerekli repo secret: `AZURE_STATIC_WEB_APPS_API_TOKEN_SWA_DTR_ASERDARGUN_COM`.

Workflow `main` push veya elle tetikleme ile çalışır. Aynı kaynak için yayınlar sıraya alınır. Hazır `dist/` yayımlanır; Azure içinde yeniden derleme yapılmaz. `release.json`, commit kimliği ve yayımlanan varlıkların SHA-256 özetlerini içerir. Anahtarlar ve alan adı doğrulama tokenları depoya yazılmaz.

Canlı doğrulama:

```sh
DTR_EXPECTED_SHA=$(git rev-parse HEAD) npm run verify:live -- https://dtr.aserdargun.com
DTR_BASE_URL=https://dtr.aserdargun.com npm run test:ui
```

IHS `aserdargun.com` bölgesinde `dtr` CNAME kaydı yukarıdaki Azure hostuna işaret eder. `_dnsauth.dtr` TXT değeri yalnızca bu Azure kaynağından alınır. DNS kaydı tek başına yayın kanıtı değildir: Azure alan adı durumu, normal TLS doğrulaması, canlı commit ve tarayıcı kontrolleri birlikte değerlendirilir.

Geri dönüş için önceki doğrulanmış commit yeniden `main` üzerinden yayımlanır. Eski SHA ile başarılı Actions kaydı karşılaştırılmadan sürüm doğrulandı sayılmaz. Sayısal laboratuvar tamamen sentetiktir; bulut yayını saha entegrasyonu oluşturmaz.
