import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(__dirname, '..');

function load(rel: string): string {
  return readFileSync(resolve(ROOT, rel), 'utf8');
}

function isPng(buf: Buffer): boolean {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 24) return false;
  if (!buf.subarray(0, 8).equals(sig)) return false;
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  return w === 32 || w === 180 ? h === w : false;
}

describe('favicon family', () => {
  it('SVG: family geometry, accent and the triplet mark', () => {
    const svg = load('public/favicon.svg');
    expect(svg).toContain('viewBox="0 0 320 320"');
    expect(svg).toMatch(/<rect[^>]*width="320"[^>]*height="320"[^>]*rx="64"[^>]*fill="#121310"/);
    expect(svg).toMatch(/<circle[^>]*cx="160"[^>]*cy="142"[^>]*r="108"[^>]*fill="#c6f36b"/);
    expect(svg).toMatch(
      /<g[^>]*fill="none"[^>]*stroke="#0c0d0a"[^>]*stroke-width="16"[^>]*stroke-linecap="round"[^>]*stroke-linejoin="round"/,
    );
    // Three columns: the middle one taller
    expect(svg).toContain('M56 142V54M100 142V24M144 142V54');
    expect(svg).toMatch(
      /<text[^>]*x="160"[^>]*y="296"[^>]*text-anchor="middle"[^>]*fill="#c6f36b"/,
    );
    expect(svg).toContain('>DTR</text>');
    expect(svg).toContain('aria-label="DTR — Digital Triplet Laboratory"');
  });

  it('index.html declares svg, 32px png and apple-touch icons', () => {
    const html = load('index.html');
    expect(html).toMatch(/<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg" \/>/);
    expect(html).toMatch(
      /<link rel="icon" type="image\/png" sizes="32x32" href="\/favicon-32\.png" \/>/,
    );
    expect(html).toMatch(
      /<link rel="apple-touch-icon" sizes="180x180" href="\/apple-touch-icon\.png" \/>/,
    );
  });

  it('PNG 32 + apple-touch 180 are valid PNGs with correct dimensions', () => {
    const p32 = readFileSync(resolve(ROOT, 'public/favicon-32.png'));
    const p180 = readFileSync(resolve(ROOT, 'public/apple-touch-icon.png'));
    expect(isPng(p32)).toBe(true);
    expect(isPng(p180)).toBe(true);
    expect(p32.readUInt32BE(16)).toBe(32);
    expect(p32.readUInt32BE(20)).toBe(32);
    expect(p180.readUInt32BE(16)).toBe(180);
    expect(p180.readUInt32BE(20)).toBe(180);
  });

  it('rejects the legacy icon, a foreign label and a foreign accent', () => {
    const validator = (svg: string): boolean => {
      if (!svg.includes('viewBox="0 0 320 320"')) return false;
      if (!/rx="64"[^>]*fill="#121310"/.test(svg)) return false;
      if (!/cx="160"[^>]*cy="142"[^>]*r="108"/.test(svg)) return false;
      if (!/fill="#c6f36b"/.test(svg)) return false;
      if (!/stroke="#0c0d0a"/.test(svg)) return false;
      if (!/>DTR</.test(svg)) return false;
      if (!/aria-label="DTR —/.test(svg)) return false;
      return true;
    };
    // Legacy 40x40 icon: no disc, no label, ground is the app's own near-black
    expect(
      validator(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" aria-label="DTR — Digital Triplet Laboratory"><rect width="40" height="40" rx="8" fill="#111514"/><path d="M11 12v16" stroke="#c6f36b" stroke-width="5" stroke-linecap="round"/><text x="20" y="22" text-anchor="middle" fill="#c6f36b">DTR</text></svg>',
      ),
    ).toBe(false);
    // Family geometry but a foreign label
    expect(
      validator(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" aria-label="MEM — Agent Memory Laboratory"><rect width="320" height="320" rx="64" fill="#121310"/><circle cx="160" cy="142" r="108" fill="#c6f36b"/><g stroke="#0c0d0a"><path d="M1 1"/></g><text x="160" y="296" text-anchor="middle" fill="#c6f36b">DTR</text></svg>',
      ),
    ).toBe(false);
    // Family geometry but a foreign accent
    expect(
      validator(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" aria-label="DTR — Digital Triplet Laboratory"><rect width="320" height="320" rx="64" fill="#121310"/><circle cx="160" cy="142" r="108" fill="#c8ff36"/><g stroke="#0c0d0a"><path d="M1 1"/></g><text x="160" y="296" text-anchor="middle" fill="#c8ff36">DTR</text></svg>',
      ),
    ).toBe(false);
    expect(validator(load('public/favicon.svg'))).toBe(true);
  });
});
