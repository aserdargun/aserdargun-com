// Public entry routes checked against each application's router or locale reader.
// DPL, CUL, DTR and MEM consume ?lang through their matching local fixes.
export const applicationLocaleRoutes = {
  ...Object.fromEntries(['jpa', 'bld', 'prh', 'rsi', 'dgm', 'lha', 'cpu', 'aia', 'vis', 'cvl', 'ilm'].map(code => [code, { en: '/?lang=en', tr: '/?lang=tr' }])),
  rtx: { en: '/?lang=en', tr: '/?lang=tr' },
  pol: { en: '/?lang=en', tr: '/?lang=tr' },
  itl: { en: '/', tr: '/tr/' },
  eng: { en: '/', tr: '/tr/' },
  // Explicit Turkish overrides a previous English preference in GPU.
  gpu: { en: '/en/', tr: '/?lang=tr' },
  ...Object.fromEntries(['llm', 'hns', 'sec', 'ctx', 'evl', 'usl', 'lcl', 'wfm', 'swi', 'aos'].map((code) => [code, { en: '/en/', tr: '/tr/' }])),
  ...Object.fromEntries(['ant', 'bee', 'tfl', 'arl', 'adp', 'wml', 'dtr', 'pdt', 'hex', 'dcl', 'dpl', 'cul', 'mem', 'cld', 'agr'].map((code) => [code, { en: '/?lang=en', tr: '/?lang=tr' }])),
  gex: { en: '/anatomy?lang=en', tr: '/anatomy?lang=tr' },
};

// Additional bilingual phrases shared by the catalog and the in-app directory.
export const searchAliases = {
  lha: "vardiya devri uzun süreli görev long horizon shift handover",
};

// These are provisioned hostnames. Adding a catalog entry must never create a
// redirect target or assume the corresponding Azure credentials exist.
export const legacyApplicationCodes = Object.freeze([
  "adp", "agr", "aia", "ant", "aos", "arl", "bee", "cld", "cpu", "ctx", "cul", "cvl",
  "dcl", "dpl", "dtr", "eng", "evl", "gex", "gpu", "hex", "hns", "ilm", "itl", "lcl",
  "llm", "mem", "pdt", "pol", "rtx", "sec", "swi", "tfl", "usl", "vis", "wfm", "wml",
]);

export function applicationUrl(application, locale) {
  if (!['en', 'tr'].includes(locale)) throw new Error(`Unsupported site locale: ${locale}`);
  const route = applicationLocaleRoutes[application.code]?.[locale];
  if (!route) return application.address;
  return new URL(route.slice(1), application.address).href;
}
