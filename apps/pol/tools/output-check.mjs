import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { variants } from './variant-inputs.mjs';

export const bloodVersion = '0.0.30';

// Tie evidence to the published card and to every derived source and oracle.
// A run with a different input or expectation cannot refresh the badges.
export function checksFor(task, lang) {
  return [
    { label: task.id + '/' + lang, card: task.snippets[lang] },
    ...variants(task, lang)
  ];
}

export function fingerprint(tasks, lang) {
  const cases = tasks.flatMap(t => {
    const s = t.snippets[lang];
    assert.ok(s?.code?.trim() && !s.na && !s.partial, 'Incomplete program ' + t.id + '/' + lang);
    return checksFor(t, lang).map(({ label, card }) =>
      [label, card.file, card.run, card.code, card.expect]);
  });
  cases.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  return {
    count: tasks.length, variants: cases.length - tasks.length,
    sha256: createHash('sha256').update(JSON.stringify(cases)).digest('hex')
  };
}

// Keep a single copy of common output. Language-specific demonstrations
// and Soufflé relation files retain their own expectations.
export function variantChecks(tasks, languages) {
  return Object.fromEntries(tasks.map(task => {
    const byLanguage = languages.map(lang => [lang, variants(task, lang)]);
    const rows = byLanguage[0][1].map(({ input, card }, i) => {
      const outputs = { default: card.expect };
      for (const [lang, items] of byLanguage) {
        const actual = items[i].card.expect;
        if (actual !== card.expect) outputs[lang] = actual;
      }
      return { input, outputs };
    });
    return [task.id, rows];
  }));
}

export function bloodCheck(tasks) {
  return { version: bloodVersion, ...fingerprint(tasks, 'blood') };
}

function lines(text) {
  if (text === '') return [];
  return text.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
}

export function checkOutput(lang, expected, stdout, cwd) {
  if (lang !== 'datalog') {
    assert.equal(typeof expected, 'string', 'Missing expected output');
    assert.deepEqual(lines(stdout), lines(expected));
    return;
  }

  // Soufflé writes one tab-separated .csv per relation. Exact field values
  // and multiplicity matter. Row order is not part of a relation.
  assert.equal(stdout, '', 'Unexpected stdout in file output mode');
  const tables = new Map();
  // A variant can legitimately produce zero rows. Keep an empty table
  // distinct from both a missing file and a row with one empty symbol.
  const entries = typeof expected === 'string'
    ? expected.split('\n\n').map(block => {
      const [file, ...rows] = block.split('\n');
      assert.ok(rows.length, 'Missing data for ' + file);
      return [file, rows];
    }) : Object.entries(expected);
  assert.ok(entries.length, 'No expected relations');
  for (const [file, rows] of entries) {
    assert.match(file, /^[a-z_]+\.csv$/);
    assert.ok(Array.isArray(rows) && !tables.has(file), 'Invalid or duplicate relation ' + file);
    tables.set(file, [...rows].sort());
  }
  const files = fs.readdirSync(cwd).filter(name => name.endsWith('.csv'));
  assert.deepEqual(files.sort(), [...tables.keys()].sort(), 'Unexpected or missing output file');
  for (const [file, expectedRows] of tables) {
    const text = fs.readFileSync(path.join(cwd, file), 'utf8');
    const actual = lines(text).sort();
    assert.deepEqual(actual, expectedRows, file + ' returned ' + JSON.stringify(actual));
  }
}

// A report is emitted only after executing all programs of each named
// language. Assembly needs a separate host on non-Apple build systems.
export function combineReports(tasks, languages, reports) {
  const tools = {};
  const verification = Object.fromEntries(tasks.map(t => [t.id, {}]));
  for (const report of reports) {
    for (const [lang, result] of Object.entries(report)) {
      assert.ok(languages.includes(lang) && !Object.hasOwn(tools, lang), 'Unknown or duplicate language ' + lang);
      const { version, platform, count, variants, sha256, passed } = result;
      assert.match(version, /^\d+(?:\.\d+)+$/);
      assert.match(platform, /^[a-z0-9]+-[a-z0-9]+$/);
      if (lang === 'asm') assert.equal(platform, 'darwin-arm64');
      if (lang === 'blood') assert.equal(version, bloodVersion);
      assert.deepEqual({ count, variants, sha256 }, fingerprint(tasks, lang), 'Stale verification for ' + lang);
      const ids = tasks.flatMap(t => checksFor(t, lang).map(c => c.label));
      assert.deepEqual([...passed].sort(), ids.sort(), 'Missing or duplicate passes for ' + lang);
      for (const { id } of tasks) verification[id][lang] = 'executed';
      tools[lang] = { version, platform, count, variants, sha256 };
    }
  }
  assert.deepEqual(Object.keys(tools).sort(), [...languages].sort(), 'Incomplete set of languages');
  // Keep the generated record stable when hosts finish in different orders.
  const ordered = values => Object.fromEntries(languages.filter(id => id in values).map(id => [id, values[id]]));
  for (const id of Object.keys(verification)) verification[id] = ordered(verification[id]);
  return { tools: ordered(tools), verification };
}
