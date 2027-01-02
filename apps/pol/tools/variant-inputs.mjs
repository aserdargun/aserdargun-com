import assert from 'node:assert/strict';
import { cases, expected } from './cases.mjs';

// Cards are standalone teaching programs with literal inputs. Only change
// the input data (and echoed input labels). Fail closed if a card moves
// the data or a literal starts matching extra places.
function change(code, before, after, count = 1) {
  const parts = code.split(before);
  assert.equal(parts.length - 1, count, 'Check input literal ' + JSON.stringify(before));
  return parts.join(String(after));
}

function variables(code, lang, { age, pi, name, alice, bob }) {
  code = change(change(change(code, '42', age), '3.14', pi), 'Ada', name, lang === 'datalog' ? 3 : 1);
  const scores = (a, b) => ({
    asm: `bob, ${b}, alice, ${a}`, bash: `score_vals=(${a} ${b})`,
    prolog: `alice-${a}, bob-${b}`, js: `alice: ${a}, bob: ${b}`,
    sql: `alice:${a},bob:${b}`, csharp: `["alice"] = ${a}, ["bob"] = ${b}`
  })[lang];
  if (scores(1, 2)) return change(code, scores(1, 2), scores(alice, bob));
  const sep = ['go', 'python'].includes(lang) ? ': ' : ', ';
  return change(change(code, '"alice"' + sep + 1, '"alice"' + sep + alice), '"bob"' + sep + 2, '"bob"' + sep + bob);
}

function fizzbuzz(code, lang, n) {
  const range = end => ({
    asm: 'cmp   w19, #' + end, rust: '1..=' + end, blood: '1..=' + end,
    python: `range(1, ${end + 1})`, bash: 'i<=' + end,
    sql: 'VALUES (' + end + ')', haskell: '[1 .. ' + end + ']',
    ocaml: '1 to ' + end, prolog: 'between(1, ' + end + ', N)', datalog: 'limitN(' + end + ').'
  })[lang] || 'i <= ' + end;
  return change(code, range(15), range(n));
}

function functions(code, lang, [a, b, x]) {
  if (lang === 'asm') {
    code = change(code, 'w0, #3', 'w0, #' + a, 2);
    return change(change(code, 'w1, #4', 'w1, #' + b), 'w0, #150', 'w0, #' + x);
  }
  if (['haskell', 'bash', 'ocaml'].includes(lang)) {
    code = change(code, 'add 3 4', `add ${a} ${b}`);
    code = change(code, 'square 3', 'square ' + a);
    return change(code, ' 150', ' ' + (x < 0 && lang !== 'bash' ? '(' + x + ')' : x), lang === 'ocaml' ? 2 : 1);
  }
  code = change(code, '(3, 4', `(${a}, ${b}`);
  if (lang !== 'datalog') {
    const call = lang === 'sql' ? 'VALUES (3)' : (lang === 'csharp' ? 'Square(' : 'square(') + '3';
    code = change(code, call, call.replace('3', a));
  }
  return change(code, '150', x, ['python', 'csharp'].includes(lang) ? 2 : 1);
}

function factorial(code, lang, n) {
  // The program prints the argument twice. Also require both real calls
  // (or all three bound/seed/result occurrences in relational programs).
  const tokens = [...code.matchAll(/\b5\b/g)];
  assert.equal(tokens.length, ['sql', 'datalog'].includes(lang) ? 5 : 4, 'Factorial argument count');
  return code.replace(/\b5\b/g, String(n));
}

const initial = { collections: [1, 2, 3, 4, 5], sorting: [5, 3, 8, 1, 9, 2], hof: [1, 2, 3, 4] };

function numbers(code, lang, task, values) {
  const format = xs => {
    if (lang === 'sql') {
      if (!xs.length) return 'SELECT 0, 0 WHERE 0';
      return 'VALUES ' + xs.map((n, i) => `(${i + 1},${n})`).join(', ');
    }
    if (lang === 'datalog') {
      return xs.map((n, i) => `item(${i + 1}, ${n}).`).join(' ');
    }
    const fields = xs.join(lang === 'ocaml' ? '; ' : lang === 'bash' ? ' ' : ', ');
    if (lang === 'bash') return '(' + fields + ')';
    if (lang === 'asm') return fields ? '.long ' + fields : '';
    return fields;
  };
  return change(code, format(initial[task]), format(values));
}

function division(code, lang, [a, b]) {
  if (lang === 'asm') {
    return change(change(code, 'w0, #10', 'w0, #' + a, 2), 'w1, #2', 'w1, #' + b);
  }
  const sep = ['bash', 'haskell', 'ocaml'].includes(lang) ? ' ' : ', ';
  return change(change(code, '10' + sep + '2', a + sep + b), '10' + sep + '0', a + sep + 0);
}

function shapes(code, lang, [r, w, h]) {
  const dims = (radius, width, height) => {
    if (lang === 'js') return ['r: ' + radius, `w: ${width}, h: ${height}`];
    if (lang === 'go') return [`Circle{${radius}}`, `Rect{${width}, ${height}}`];
    if (lang === 'ocaml') return [`Circle ${radius}.`, `Rect (${width}., ${height}.)`];
    if (lang === 'bash') return [`area circle ${radius}`, `area rect ${width} ${height}`];
    if (lang === 'haskell') return [`Circle ${radius}`, `Rect ${width} ${height}`];
    if (lang === 'prolog') return [`area(circle(${radius})`, `area(rect(${width}, ${height})`];
    if (['java', 'csharp', 'python'].includes(lang)) return [`Circle(${radius})`, `Rect(${width}, ${height})`];
    return [radius + '.0', `${width}.0, ${height}.0`];
  };
  const labels = (a, b, c) => [`circle(${a})=`, `rect(${b},${c})=`, ...dims(a, b, c)];
  const to = labels(r, w, h);
  return labels(2, 3, 4).reduce((s, from, i) => change(s, from, to[i]), code);
}

function jobs(code, lang, [a, b, c, d]) {
  if (lang === 'sql' || lang === 'datalog') {
    const rows = xs => xs.map((n, i) => {
      const pair = `(${i < 2 ? 1 : 2}, ${n})`;
      return lang === 'sql' ? pair : 'job' + pair + '.';
    }).join(lang === 'sql' ? ', ' : ' ');
    return change(code, rows([1, 2, 3, 4]), rows([a, b, c, d]));
  }
  const sep = ['bash', 'haskell', 'ocaml'].includes(lang) ? ' ' : ', ';
  return change(change(code, '1' + sep + '2', a + sep + b), '3' + sep + '4', c + sep + d);
}

// Serialize the same directed edges using each lesson's data structure.
function graphData(lang, edges) {
  const nodes = [...'abcde'];
  if (lang === 'c') return nodes.map(a => '{' + nodes.map(b => Number(edges.includes(a + b))).join(', ') + '}').join(',\n                     ');
  if (lang === 'asm') return edges.map(([a, b]) => `.quad node${a.toUpperCase()}, node${b.toUpperCase()}`).join('\n    ');
  if (lang === 'bash') return edges.map(([a, b]) => a + ':' + b).join(' ');
  if (lang === 'prolog') return edges.map(([a, b]) => `edge(${a}, ${b}).`).join('\n');
  if (lang === 'datalog') return edges.map(([a, b]) => `edge("${a}", "${b}").`).join(' ');
  if (['rust', 'blood'].includes(lang)) return edges.map(([a, b]) => `("${a}", "${b}")`).join(', ');
  if (['sql', 'haskell', 'ocaml'].includes(lang)) return edges.map(([a, b]) => `('${a}', '${b}')`).join(lang === 'ocaml' ? '; ' : ', ');
  const sources = [...new Set(edges.map(([a]) => a))];
  const rows = sources.map(a => {
    const values = edges.filter(([u]) => u === a).map(([, b]) => '"' + b + '"').join(', ');
    return {
      cpp: `{"${a}", {${values}}}`, go: `"${a}": {${values}}`,
      csharp: `["${a}"] = new[] { ${values} }`, java: `"${a}", List.of(${values})`,
      python: `"${a}": [${values}]`, js: `${a}: [${values.replaceAll('"', "'")}]`
    }[lang];
  });
  return rows.join({ go: ',\n\t\t', java: ',\n                ', csharp: ',\n    ' }[lang] || ', ');
}

function withInput(code, task, lang, data) {
  switch (task) {
    case 'hello': return change(code, 'Hello, World!', data, lang === 'csharp' ? 2 : 1);
    case 'variables': return variables(code, lang, data);
    case 'fizzbuzz': return fizzbuzz(code, lang, data);
    case 'functions': return functions(code, lang, data);
    case 'factorial': return factorial(code, lang, data);
    case 'collections': case 'sorting': case 'hof': return numbers(code, lang, task, data);
    case 'wordcount': return change(code, 'the cat sat on the mat the cat', data);
    case 'errors': return division(code, lang, data);
    case 'adt': return shapes(code, lang, data);
    case 'concurrency': return jobs(code, lang, data);
    case 'graph': return change(code, graphData(lang, ['ab', 'bc', 'ad', 'de']), graphData(lang, data));
    default: throw new Error('No input adapter for ' + task);
  }
}

export function variants(task, lang) {
  const card = task.snippets[lang];
  const sources = new Set([card.code]);
  return Object.entries(cases[task.id]).map(([name, input]) => {
    const label = [task.id, lang, name].join('/');
    try {
      const code = withInput(card.code, task.id, lang, input);
      assert.ok(!sources.has(code), 'Duplicate or unchanged source');
      sources.add(code);
      return { label, input, card: { ...card, code, expect: expected(task.id, lang, input) } };
    } catch (error) {
      throw new Error(label + ': ' + error.message, { cause: error });
    }
  });
}
