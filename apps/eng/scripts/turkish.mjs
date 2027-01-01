import * as parser from 'parse5';
import { readFileSync } from 'node:fs';
import { translateDocument } from '../../../packages/publication/translate.mjs';
import copy from '../src/tr.json' with { type: 'json' };

function translate(html) {
  const destinations = new Map([
    ['https://aserdargun.com/', 'https://aserdargun.com/tr/'],
    ['https://aserdargun.com/#learning', 'https://aserdargun.com/tr/#learning'],
    ...['eng', 'wfm', 'swi', 'itl'].map(code => [`https://${code}.aserdargun.com/`, `https://${code}.aserdargun.com/tr/`]),
    ['https://hex.aserdargun.com/', 'https://hex.aserdargun.com/?lang=tr'],
  ]);
  return translateDocument(parser, html, copy, { link: href => destinations.get(href) ?? href });
}

export function turkishManifesto() {
  return {
    name: 'eng-turkish-manifesto',
    enforce: 'post',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split('?')[0] !== '/tr/') return next();
        try {
          const source = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(await server.transformIndexHtml('/index.html', translate(source)));
        } catch (error) { next(error); }
      });
    },
    generateBundle(_, bundle) {
      this.emitFile({ type: 'asset', fileName: 'tr/index.html', source: translate(bundle['index.html'].source) });
    },
  };
}
