import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

export const bloodVersion = '0.0.30';

// A digest covers exactly what can be copied from the cards. Identical
// programs presented in a different order have the same digest.
export function fingerprint(tasks, lang) {
  const cases = tasks.map(t => {
    const s = t.snippets[lang];
    assert.ok(s?.code?.trim() && !s.na && !s.partial, 'Incomplete program ' + t.id + '/' + lang);
    return [t.id, s.file, s.run, s.code, s.expect];
  });
  cases.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  return {
    count: cases.length,
    sha256: createHash('sha256').update(JSON.stringify(cases)).digest('hex')
  };
}

export function bloodCheck(tasks) {
  return { version: bloodVersion, ...fingerprint(tasks, 'blood') };
}

function lines(text) {
  return text.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
}

export function checkOutput(lang, expected, stdout, cwd) {
  assert.ok(typeof expected === 'string' && expected.length, 'Missing expected output');
  if (lang !== 'datalog') {
    assert.deepEqual(lines(stdout), lines(expected));
    return;
  }

  // Soufflé writes one tab-separated .csv per relation. Exact field values
  // and multiplicity matter. Row order is not part of a relation.
  assert.equal(stdout, '', 'Unexpected stdout in file output mode');
  const tables = new Map();
  for (const block of expected.split('\n\n')) {
    const [file, ...rows] = block.split('\n');
    assert.match(file, /^[a-z_]+\.csv$/);
    assert.ok(rows.length && !tables.has(file), 'Missing data or duplicate relation ' + file);
    tables.set(file, rows.sort());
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
      const { version, platform, count, sha256, passed } = result;
      assert.match(version, /^\d+(?:\.\d+)+$/);
      assert.match(platform, /^[a-z0-9]+-[a-z0-9]+$/);
      if (lang === 'asm') assert.equal(platform, 'darwin-arm64');
      if (lang === 'blood') assert.equal(version, bloodVersion);
      assert.deepEqual({ count, sha256 }, fingerprint(tasks, lang), 'Stale verification for ' + lang);
      const ids = tasks.map(t => t.id);
      assert.deepEqual([...passed].sort(), ids.sort(), 'Missing or duplicate passes for ' + lang);
      for (const id of ids) verification[id][lang] = 'executed';
      tools[lang] = { version, platform, count, sha256 };
    }
  }
  assert.deepEqual(Object.keys(tools).sort(), [...languages].sort(), 'Incomplete set of languages');
  // Keep the generated record stable when hosts finish in different orders.
  const ordered = values => Object.fromEntries(languages.filter(id => id in values).map(id => [id, values[id]]));
  for (const id of Object.keys(verification)) verification[id] = ordered(verification[id]);
  return { tools: ordered(tools), verification };
}
