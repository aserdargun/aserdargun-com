// Public entry routes checked against each application's router or locale reader.
// DPL, CUL, DTR and MEM consume ?lang through their matching local fixes.
export const applicationLocaleRoutes = {
  ...Object.fromEntries(['jpa', 'prh', 'rsi'].map(code => [code, { en: '/?lang=en', tr: '/?lang=tr' }])),
  aia: { en: '/', tr: '/' }, // English-only research console.
  rtx: { en: '/?lang=en', tr: '/?lang=tr' },
  cpu: { en: '/', tr: '/' }, // Bilingual; language is selected inside CPU Atlas (English by default).
  pol: { en: '/', tr: '/' }, // English-only.
  itl: { en: '/', tr: '/' }, // English-only.
  eng: { en: '/', tr: '/' }, // English-only.
  vis: { en: '/', tr: '/' }, // Bilingual in one page; the language switch is in the interface.
  cvl: { en: '/', tr: '/' }, // Same surface as VIS: one page, language switch inside.
  ilm: { en: '/', tr: '/' }, // Bilingual in one page; the language switch is in the HUD.
  gpu: { en: '/en/', tr: '/' },
  ...Object.fromEntries(['llm', 'hns', 'sec', 'ctx', 'evl', 'usl', 'lcl', 'wfm', 'swi', 'aos'].map((code) => [code, { en: '/en/', tr: '/tr/' }])),
  ...Object.fromEntries(['ant', 'bee', 'tfl', 'arl', 'adp', 'wml', 'dtr', 'pdt', 'hex', 'dcl', 'dpl', 'cul', 'mem', 'cld', 'agr'].map((code) => [code, { en: '/?lang=en', tr: '/?lang=tr' }])),
  gex: { en: '/anatomy?lang=en', tr: '/anatomy?lang=tr' },
};

// Path-native lessons have never had a standalone Azure hostname.
export const legacyApplicationCodes = Object.keys(applicationLocaleRoutes)
  .filter(code => !['jpa', 'prh', 'rsi'].includes(code)).sort();

export function applicationUrl(application, locale) {
  if (!['en', 'tr'].includes(locale)) throw new Error(`Unsupported site locale: ${locale}`);
  const route = applicationLocaleRoutes[application.code]?.[locale];
  if (!route) return application.address;
  return new URL(route.slice(1), application.address).href;
}
