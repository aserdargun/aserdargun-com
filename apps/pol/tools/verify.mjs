#!/usr/bin/env node
// Run the exact displayed examples outside the browser. A complete run, or a
// complete set of fresh reports from different hosts, may update the badges.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { bloodCheck, bloodVersion, checkOutput, checksFor, combineReports, fingerprint, variantChecks } from './output-check.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { values: args } = parseArgs({ options: {
  only: { type: 'string' }, languages: { type: 'string' }, report: { type: 'string' },
  merge: { type: 'string', multiple: true }, blood: { type: 'boolean' },
  quiet: { type: 'boolean' }, portable: { type: 'boolean' }, 'no-write': { type: 'boolean' }
} });
const { only, quiet } = args;
const env = {
  ...process.env, BLOOD_TOOLCHAIN: 'local', BLOOD_NO_VERDICT_CACHE: '1',
  DOTNET_NOLOGO: '1', DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_GENERATE_ASPNET_CERTIFICATE: 'false',
  DOTNET_CLI_WORKLOAD_UPDATE_NOTIFY_DISABLE: 'true'
};
const tools = {
  asm: 'clang', c: 'clang', cpp: 'clang++', rust: 'rustc', blood: 'blood',
  go: 'go', java: 'java', csharp: 'dotnet', python: 'python3', js: 'node',
  bash: 'bash', sql: 'sqlite3', haskell: 'runghc', ocaml: 'ocaml',
  prolog: 'swipl', datalog: 'souffle'
};
const binary = lang => lang === 'blood' && env.BLOOD_BIN ? env.BLOOD_BIN : tools[lang];
const platform = process.platform + '-' + process.arch;

function toolVersion(lang) {
  if (lang === 'asm') assert.equal(platform, 'darwin-arm64', 'Assembly requires arm64 macOS');
  const flag = lang === 'go' ? 'version' : lang === 'ocaml' ? '-version' : '--version';
  const info = execFileSync(binary(lang), [flag], { env, encoding: 'utf8', timeout: 15000, stdio: 'pipe' });
  const version = info.match(/\d+(?:\.\d+)+/)?.[0];
  assert.ok(version, 'No version from ' + tools[lang]);
  if (lang === 'blood') assert.equal(version, bloodVersion, 'Wrong Blood compiler');
  return version;
}

// Use argument arrays, an isolated working directory and explicit redirection.
// Reject drift between a card's copyable command and what is actually run.
function execute(lang, taskId, s, cwd) {
  assert.match(s.file, /^[A-Za-z0-9_]+\.[A-Za-z0-9]+$/);
  assert.match(taskId, /^[a-z]+$/);
  const file = path.join(cwd, s.file);
  fs.writeFileSync(file, s.code);
  const options = { cwd, env, stdio: 'pipe', timeout: 90000, encoding: 'utf8' };
  // These two cards include their own multi-process Bash launcher. Pass
  // its displayed body directly to Bash without a second shell expansion.
  if (taskId === 'concurrency' && ['sql', 'datalog'].includes(lang)) {
    assert.equal(s.file, lang === 'sql' ? 'concurrency.sql' : 'concurrency.dl');
    const launcher = /^bash -c '([^']+)'$/.exec(s.run);
    assert.ok(launcher && launcher[1].includes(s.file), 'Invalid worker command');
    return execFileSync('bash', ['-c', launcher[1]], options);
  }
  const flags = {
    asm: ['-arch', 'arm64'], cpp: ['-std=c++20'], blood: ['run', '--offline'],
    go: ['run'], csharp: ['run'], sql: [':memory:'], prolog: ['-q', '-g', 'main', '-t', 'halt']
  }[lang] || [];
  if (['asm', 'cpp', 'c'].includes(lang) && taskId === 'concurrency') flags.push('-pthread');
  const compile = ['asm', 'c', 'cpp', 'rust'].includes(lang);
  const sql = lang === 'sql';
  const argv = sql ? flags : [...flags, s.file];
  if (compile) argv.push('-o', taskId);
  const command = [tools[lang], ...argv].join(' ') + (sql ? ' < ' + s.file : '') +
    (compile ? ' && ./' + taskId : '');
  assert.equal(s.run, command);
  const output = execFileSync(binary(lang), argv, { ...options, input: sql ? fs.readFileSync(file) : undefined });
  return compile ? execFileSync('./' + taskId, [], options) : output;
}

/* ---------------------------- load the data ------------------------------ */
const dataFiles = fs.readdirSync(path.join(ROOT, 'data'))
  .filter(f => f.endsWith('.js'))
  .sort();

const sandbox = { window: {}, console };
vm.createContext(sandbox);
for (const f of dataFiles) {
  const src = fs.readFileSync(path.join(ROOT, 'data', f), 'utf8');
  vm.runInContext(src, sandbox, { filename: `data/${f}` });
}
const W = sandbox.window;
const tasks = Object.keys(W)
  .filter(k => k.startsWith('RECIPES_'))
  .flatMap(k => W[k]);
const langIds = W.LANGUAGE_ORDER;
assert.equal(new Set(langIds).size, 16);
assert.equal(langIds.length, 16);
assert.equal(new Set(tasks.map(t => t.id)).size, 13);
assert.equal(tasks.length, 13);

const errors = [];
const warnings = [];

// Catch broken escapes before invoking any compiler.
const QUOTE_CHECKED = new Set(['asm', 'c', 'cpp', 'rust', 'blood', 'go', 'java', 'csharp', 'python', 'haskell']);
function brokenString(code) {
  // looks for a double-quoted literal that is still open when the line ends
  let inStr = false, inChar = false;
  const lines = code.split('\n');
  for (let n = 0; n < lines.length; n++) {
    const line = lines[n];
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '\\' && (inStr || inChar)) { i++; continue; }        // escape
      if (inStr) { if (ch === '"') inStr = false; continue; }
      if (inChar) { if (ch === "'") inChar = false; continue; }
      if (ch === '"' && !inChar) inStr = true;
      else if (ch === "'" && line[i + 1] && line[i + 2] === "'") { i += 2; }  // char 'a'
      else if (ch === '/' && line[i + 1] === '/') break;                       // line comment
    }
    if (inStr) return n + 1;
  }
  return 0;
}

// Check the complete corpus even during a single-language run.
for (const task of tasks) {
  const blood = task.snippets?.blood;
  if (!blood?.code || blood.na || blood.partial || blood.file !== task.id + '.blood' ||
      blood.run !== 'blood run --offline ' + blood.file || typeof blood.expect !== 'string') {
    errors.push(task.id + ': expected a complete, runnable Blood example');
  }
  if (!task.id) errors.push('task without id');
  if (!task.prompt) errors.push(`${task.id}: missing prompt`);
  if (!task.takeaway) errors.push(`${task.id}: missing takeaway`);
  const langs = Object.keys(task.snippets || {});
  for (const id of langs) {
    if (!langIds.includes(id)) errors.push(`${task.id}/${id}: unknown language id`);
    const s = task.snippets[id];
    if (s.na || s.partial) errors.push(task.id + '/' + id + ': expected a complete program');
    if (QUOTE_CHECKED.has(id) && s.code && brokenString(s.code)) errors.push(task.id + '/' + id + ': unterminated string');
    if (!s.code?.trim()) errors.push(`${task.id}/${id}: no code`);
    if (!s.run) errors.push(`${task.id}/${id}: no run command`);
    if (!s.file) errors.push(`${task.id}/${id}: no filename`);
    if (!s.note) warnings.push(`${task.id}/${id}: no note`);
    if (typeof s.expect !== 'string' || !s.expect)
      errors.push(`${task.id}/${id}: missing expected output`);
  }
  const missing = langIds.filter(l => !langs.includes(l));
  if (missing.length) errors.push(`${task.id}: missing ${missing.join(', ')}`);
}

function run(languages) {
  const records = {};
  const failed = [];
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pol-verify-'));
  try {
    for (const lang of languages) {
      const version = toolVersion(lang);
      if (!quiet) console.log(tools[lang], version, platform);
      const passed = [];
      for (const task of tasks) {
        if (only && task.id !== only) continue;
        for (const { label, card, input } of checksFor(task, lang)) {
          const cwd = fs.mkdtempSync(path.join(tmpRoot, 'case-'));
          try {
            const out = execute(lang, task.id, card, cwd);
            checkOutput(lang, card.expect, out, cwd);
            if (!quiet) console.log('PASS ' + label);
            passed.push(label);
          } catch (error) {
            failed.push(label);
            const detail = error.stderr?.length ? error.stderr : error.stdout?.length ? error.stdout : error.message;
            console.error('FAIL ' + label, JSON.stringify(input ?? 'sample'), String(detail).slice(0, 1500));
          }
        }
      }
      records[lang] = { version, platform, ...fingerprint(tasks, lang), passed };
    }
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
  const labels = Object.values(records).flatMap(item => item.passed);
  const n = labels.length;
  const base = labels.filter(label => label.split('/').length === 2).length;
  console.log(base + ' published examples and ' + (n - base) + ' variations passed');
  console.log(n + ' output checks passed, ' + failed.length + ' failed');
  if (failed.length) throw new Error('Failed checks: ' + failed.join(', '));
  if (!n) throw new Error('No runnable programs selected');
  return records;
}

function writeManifest(reports) {
  const result = combineReports(tasks, langIds, reports);
  const tools = Object.values(result.tools);
  const programs = tools.reduce((n, t) => n + t.count, 0);
  const extra = tools.reduce((n, t) => n + t.variants, 0);
  console.log('Verified ' + programs + ' examples + ' + extra + ' variants = ' + (programs + extra) + ' checks.');
  if (args['no-write']) return;
  const rows = entries => '{\n' + Object.entries(entries).map(([id, value]) =>
    '  ' + JSON.stringify(id) + ': ' + JSON.stringify(value)).join(',\n') + '\n}';
  const source = [
    '/* Generated by tools/verify.mjs after all output checks passed. */',
    'window.BLOOD_CHECK = ' + JSON.stringify(bloodCheck(tasks)) + ';',
    'window.TOOLCHAINS = ' + rows(result.tools) + ';',
    'window.VARIANT_CHECKS = ' + rows(variantChecks(tasks, langIds)) + ';',
    'window.VERIFICATION = ' + rows(result.verification) + ';', ''
  ].join('\n');
  const file = path.join(ROOT, 'data', 'verification.js');
  fs.writeFileSync(file, source);
  console.log('Recorded ' + Object.values(result.tools).reduce((n, t) => n + t.count, 0)
    + ' passing programs across ' + langIds.length + ' languages.');
}

function main() {
  if (errors.length) throw new Error(errors.join('\n'));
  if (warnings.length && !quiet) console.warn(warnings.join('\n'));
  if (args.merge) {
    assert.ok(Object.keys(args).every(k => ['merge', 'quiet', 'no-write'].includes(k)), 'Use only --merge, --no-write and --quiet when combining reports');
    writeManifest(args.merge.map(file => JSON.parse(fs.readFileSync(file, 'utf8'))));
    return;
  }
  assert.ok([args.portable, args.blood, args.languages].filter(x => x !== undefined).length <= 1,
    'Select one of --portable, --blood or --languages');
  if (only !== undefined) assert.ok(tasks.some(t => t.id === only), 'Unknown task');
  assert.ok(!only || !args.report, 'A single task cannot produce a complete language report');
  const languages = args.blood ? ['blood'] : args.languages?.split(',') ??
    langIds.filter(lang => !args.portable || lang !== 'asm');
  assert.ok(languages.every(lang => langIds.includes(lang)) && new Set(languages).size === languages.length,
    'Unknown or duplicate language');
  const records = run(languages);
  if (args.report) {
    combineReports(tasks, languages, [records]);
    fs.writeFileSync(args.report, JSON.stringify(records, null, 2) + '\n');
  } else if (!args['no-write'] && !args.portable && !args.blood && !args.languages && !only) {
    writeManifest([records]);
  }
}

try { main(); }
catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
