// Every variant uses the same input in all 16 languages. These are data,
// not alternate solutions to run instead of the programs on the cards.
export const cases = {
  hello: { unicode: 'Merhaba, Dünya!', empty: '' },
  variables: {
    changed: { age: 17, name: 'Ece', pi: 1.25, alice: 9, bob: 4 },
    zero: { age: 0, name: '', pi: 0.25, alice: 0, bob: 0 }
  },
  fizzbuzz: { twoCycles: 31, single: 1, empty: 0 },
  functions: { interior: [6, 8, 37], below: [0, 7, -1], upper: [9, 0, 100] },
  factorial: { seven: 7, one: 1, zero: 0 },
  collections: {
    mixed: [8, 3, 8, 2, 0, -2], negative: [-9, -4, -7], odd: [5], empty: []
  },
  sorting: {
    reversed: [9, 8, 7, 6, 5, 4], repeated: [2, -1, 0, 2, -1, 5, 2], single: [9], empty: []
  },
  wordcount: {
    changed: 'red fox fox blue red fox', single: 'only',
    ties: '  zebra  apple ant zebra   ant apple  ', empty: ''
  },
  errors: { exact: [81, 9], remainder: [7, 3], zero: [0, 1] },
  hof: { mixed: [8, -3, 8, 0, -2], odd: [5, 3, 1], even: [4, 2, 6, 0], empty: [] },
  adt: { resized: [3, 7, 5], zero: [0, 0, 8], unit: [1, 1, 1] },
  // Some workers sum inclusive ranges, others sum pairs. Use adjacent
  // endpoints, or zeroes where a singleton range and a pair agree.
  concurrency: { moved: [6, 7, 10, 11], overlapping: [0, 1, 0, 1], zero: [0, 0, 0, 0] },
  graph: {
    diamond: ['ac', 'ad', 'ce', 'de'], cycle: ['ab', 'bc', 'ca', 'de'],
    selfLoop: ['aa', 'ac', 'cc', 'ed'], isolated: ['bc', 'cb', 'de', 'ed']
  }
};

const sum = xs => xs.reduce((a, b) => a + b, 0);
const table = (name, rows) => ({ [name + '.csv']: rows });
const result = (lang, line) => lang === 'datalog' ? table('result', [line]) : line;

// Compute the oracle independently of the snippets and the displayed
// sample output. Soufflé results are unordered relations, with row counts.
export function expected(task, lang, input) {
  const dl = lang === 'datalog';
  switch (task) {
    case 'hello':
      return dl ? table('greeting', [input]) : input + '\n';
    case 'variables': {
      const { age, name, pi, alice, bob } = input;
      if (dl) return {
        'person.csv': [`${name}\t${age + 1}\t${pi}`],
        'tags_of.csv': [name + '\tc', name + '\trust'],
        'tag_count.csv': [name + '\t2'],
        'score.csv': ['alice\t' + alice, 'bob\t' + bob]
      };
      return `age=${age + 1} pi=${pi} name=${name} tags=[c,rust] scores={alice:${alice},bob:${bob}}` +
        (lang === 'js' ? '\ntypes: number number string object' : '');
    }
    case 'fizzbuzz': {
      const words = [], plain = [], lines = [];
      for (let n = 1; n <= input; n++) {
        const value = (n % 3 ? '' : 'Fizz') + (n % 5 ? '' : 'Buzz');
        if (value) words.push(n + '\t' + value);
        else plain.push(String(n));
        lines.push(value || String(n));
      }
      return dl ? { 'word.csv': words, 'plain.csv': plain } : lines.join('\n');
    }
    case 'functions': {
      const [a, b, x] = input;
      const clamp = Math.max(0, Math.min(x, 100));
      if (dl) return table('result', ['add\t' + (a + b), 'square\t' + a ** 2, 'clamp\t' + clamp]);
      const extra = {
        csharp: 'named arguments too: clamp with hi:50 = ' + Math.min(50, clamp),
        python: 'keyword arguments too: ' + Math.min(50, clamp),
        js: 'arguments are not checked: 34', haskell: 'partial application: [2,3,4]',
        ocaml: 'with optional arguments: ' + clamp
      }[lang];
      return `add=${a + b} square=${a ** 2} clamp=${clamp}` + (extra ? '\n' + extra : '');
    }
    case 'factorial': {
      let product = 1;
      for (let n = 2; n <= input; n++) product *= n;
      const extra = {
        python: '\nrecursion limit is 1000',
        js: '\nstack depth is limited; the engine throws RangeError, not a crash'
      }[lang] || '';
      return result(lang, `factorial(${input})=${product} iterative(${input})=${product}` + extra);
    }
    case 'collections': {
      const evens = input.filter(n => n % 2 === 0);
      const largest = input.length ? Math.max(...input) : 'none';
      if (dl) return {
        'total.csv': [String(sum(input))],
        'largest.csv': input.length ? [String(largest)] : [],
        'even.csv': input.flatMap((n, i) => n % 2 ? [] : [`${i + 1}\t${n}`])
      };
      return `sum=${sum(input)} evens=[${evens}] max=${largest}`;
    }
    case 'sorting': {
      const sorted = [...input].sort((a, b) => a - b);
      return dl ? table('rank', sorted.map((v, i) => v + '\t' + (i + 1))) : `sorted=[${sorted}]`;
    }
    case 'wordcount': {
      const counts = new Map();
      for (const word of input.match(/[^ ]+/g) || []) counts.set(word, (counts.get(word) || 0) + 1);
      const top = [...counts].sort(([a, n], [b, m]) => m - n || (a < b ? -1 : a > b ? 1 : 0))
        .slice(0, 2).map(([word, count]) => word + '=' + count);
      return dl ? table('top', top.map((line, i) => i + 1 + '\t' + line)) : top.join('\n');
    }
    case 'errors': {
      const [a, b] = input;
      return result(lang, `ok=${Math.trunc(a / b)} err=division by zero`);
    }
    case 'hof': {
      const doubles = input.map(n => 2 * n);
      const evens = input.filter(n => n % 2 === 0);
      const extra = {
        js: '\nodd doubled total=' + 2 * sum(input.filter(n => n % 2)),
        csharp: `\nmethod group works too: [${doubles}]`
      }[lang] || '';
      return result(lang, `doubled=[${doubles}] evens=[${evens}] sum=${sum(input)}` + extra);
    }
    case 'adt': {
      const [r, w, h] = input;
      return result(lang, `circle(${r})=${(3.14159 * r * r).toFixed(2)} rect(${w},${h})=${(w * h).toFixed(2)} unknown=0.00`);
    }
    case 'concurrency': {
      const extra = {
        python: '\nthe GIL means these two threads never run bytecode at the same time',
        js: '\none thread, one event loop: the workers interleaved, they did not race'
      }[lang] || '';
      return result(lang, 'total=' + sum(input) + extra);
    }
    case 'graph': {
      const seen = new Set(['a']);
      for (const node of seen) {
        for (const [from, to] of input) if (from === node) seen.add(to);
      }
      seen.delete('a');
      const names = [...seen].sort();
      return dl ? table('reachable', names) : 'reachable=' + names.join(',');
    }
    default: throw new Error('No oracle for ' + task);
  }
}
