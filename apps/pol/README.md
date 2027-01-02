# POL — Programming Languages

An app that shows the fundamentals of programming languages by doing the same thirteen
tasks in sixteen languages — the similarities first, then the real differences.

POL is the bilingual programming foundations companion in the [aserdargun.com](https://aserdargun.com/) learning system, under [GPU](https://gpu.aserdargun.com/) alongside [GEX](https://gex.aserdargun.com/). These are learning relationships; POL displays examples and does not execute programs in the browser. The About & sources view links the portfolio, dialect boundaries and official references.

**Assembly · C · C++ · Rust · Blood · Go · Java · C# · Python · JavaScript · Bash · SQL · Haskell · OCaml · Prolog · Datalog**

---

## Compare Blood

[Blood in Turkish](https://aserdargun.com/pol/?lang=tr#/language/blood) · [English](https://aserdargun.com/pol/?lang=en#/language/blood) · [Blood, Rust and Go](https://aserdargun.com/pol/?lang=tr#/compare?langs=blood,rust,go&task=concurrency)

Choose any two or three languages. Select a task to put its implementations above
the twelve axes. The URL keeps the chosen languages and task. All thirteen Blood
programs are standalone files for [Blood 0.0.30](https://github.com/anomalyco/blood/releases/tag/v0.0.30).
Save the copied code under the filename in the command, then run it from that directory.

```sh
blood run --offline concurrency.blood
# total=10
```

The examples use the versioned [language](https://github.com/anomalyco/blood/blob/v0.0.30/docs/guide/language.md),
[ownership](https://github.com/anomalyco/blood/blob/v0.0.30/docs/guide/ownership.md),
[effects](https://github.com/anomalyco/blood/blob/v0.0.30/docs/guide/effects.md) and
[concurrency](https://github.com/anomalyco/blood/blob/v0.0.30/docs/guide/concurrency.md) guides.
The [BLD lab](https://aserdargun.com/bld/) introduces the same ideas with a tram ticket.

## Running it

No build step, no dependencies, no network:

```bash
open index.html            # macOS: opens it in your browser
```

or serve the folder if you prefer a real origin:

```bash
python3 -m http.server 8000     # then visit http://localhost:8000
```

Everything is loaded with plain `<script>` tags, so it also works straight off the
filesystem. The only external requirement is a browser.

## What is in it

| | count | what it is |
|---|---|---|
| Languages | 16 | profiled on the same twelve axes, in the order C grew up: machine → systems → managed → dynamic → shell → relational → functional → logic |
| Tasks | 13 | each one isolates a different fundamental and has a prompt in English and Turkish |
| Code examples | 208 | a complete solution for every task in every language |
| Executed & output-checked | 208 | 195 console outputs and 13 sets of Soufflé output files |
| Additional inputs | 672 | 42 per language, at least two per program |
| Awaiting execution | 0 | every card with source code has a passing result |

The tasks, in the order the app presents them:

**Basics** — Hello World · values, types and mutation · conditionals and loops (FizzBuzz) · functions
**Data & algorithms** — recursion (factorial) · collections (sum, filter, max) · sorting (insertion sort) · text processing (word frequency)
**Paradigms** — higher-order functions · sum types and pattern matching · error handling
**Systems reality** — concurrency · graph reachability (the flagship imperative-versus-declarative comparison)

Plus three reference sections: twelve **fundamentals** pages (each introducing common ideas
before listing implementation differences), a **capability matrix** of 15 capabilities ×
16 languages, and a **compare** view that puts any two or three languages side by side.

## How the content is organised

```
index.html                 the shell: header, nav, script order
favicon.svg                the app icon: the portfolio family template, no raster payload
icon.png apple-icon.png    the same icon at 180×180, rendered from favicon.svg
app.js                     router and every view (no framework)
assets/styles.css          two themes, one column of reading width
assets/highlight.js        dependency-free tokenizer for all sixteen languages
data/languages.js          the sixteen profiles, twelve axes each
data/concepts.js           the fundamentals + the capability matrix
data/recipes-basics.js     tasks 1–4
data/recipes-data.js       tasks 5–8
data/recipes-paradigms.js  tasks 9–10
data/recipes-errors.js     task 11
data/recipes-systems.js    tasks 12–13
data/verification.js       generated: which snippets were executed
tools/verify.mjs           executes the programs and records results
tools/cases.mjs            named inputs and independent expected results
tools/variant-inputs.mjs   substitutions for the input syntax of each card
tools/output-check.mjs     compares console lines and Soufflé tables, validates reports
tools/check-ui.mjs         identity + highlighter invariants + headless-browser render checks
```

### A snippet

```js
{
  file: 'fizzbuzz.c',        // what the run command assumes
  effort: 1,                 // 1 trivial … 5 fights you — rendered as a dot meter
  run: 'clang fizzbuzz.c -o fizzbuzz && ./fizzbuzz',
  code: `...`,
  expect: '1\n2\nFizz\n...', // expected stdout, or named Soufflé tables
  note: 'why it looks like this in this language'
}
```

A task carries `prompt` (the algorithm, stated once), `why` (why this task earns its place)
and `takeaway` (what the sixteen versions show collectively). The app renders `takeaway` as the
"What it shows" panel and derives everything else — counts, efforts, badges — from the data.

## Verifying it

Use `npm run check` for lint, tests, the static export and the browser checks.
It requires no language SDKs beyond Node. It checks each recorded result against the
current task ID, file name, source, command and expected output. A changed example
needs a fresh run before the portfolio build will accept its badge.

For execution, put the tools for the requested languages on PATH. Use an absolute
`BLOOD_BIN` to select Blood 0.0.30 if required. The verifier uses a separate temporary
directory per example and checks that the command matches the learner's card.
A missing tool, nonzero exit, timeout or unexpected output fails the check.

Each check runs the original card first. It then runs a temporary copy for each
named input in `tools/cases.mjs`. The adapters replace the example data and any
echoed input labels, keeping the file name, command and algorithm. They check
the number of matches and reject unchanged or repeated sources. Each language
runs 13 original inputs and 42 variants. The same 42 inputs apply across languages.
The separate calculation in `expected()` accounts for each output format.

Examples include an empty greeting, zero factorial, negative values, repeated
items, a tied word count with extra spaces, integer division with a remainder,
zero-sized shapes, overlapping work and a graph with a cycle. The card's
**Additional checks** panel shows the verified inputs and outputs in both locales.
A blank line differs from no output, and an empty relation still requires a file.
For the three empty C arrays the harness uses Clang’s empty initializer extension.
Run the listed Clang command for those cases.

```bash
npm run verify:blood
node tools/verify.mjs --languages prolog,datalog --only graph
node tools/verify.mjs --languages rust,go,java,csharp
npm run verify                 # all 15 portable languages, read only
node tools/verify.mjs          # all 16 on an arm64 Mac, refresh the manifest
```

For a split run use the same source revision on each host. Copy the reports to
one directory before merging. Reports with missing, duplicate or stale cases
are rejected. A single-task run cannot update the published record.

```bash
# macOS on Apple silicon
node tools/verify.mjs --languages asm,c,cpp,blood,java,csharp,python,js,bash,sql,datalog --report mac.json
# Linux
node tools/verify.mjs --languages rust,go,haskell,ocaml,prolog --report linux.json
# Once both reports are present
node tools/verify.mjs --merge mac.json --merge linux.json
npm run check
```

Each console check allows one optional final newline and treats CRLF like LF.
Other spaces and blank lines matter. Soufflé produces tab-separated `.csv` files.
Each expected block starts with a filename, then one row per line. The check compares
file names and rows, including repeated rows, and ignores row order. The SQL checks
pass the saved file to SQLite through standard input.

The [concurrency comparison](https://aserdargun.com/pol/?lang=en#/compare?langs=asm,sql,datalog&task=concurrency)
shows two kinds of coordination. Assembly uses POSIX threads and separate slots
in shared memory. For SQLite and Soufflé, copy the entire Bash command after
saving the program. Bash starts two processes, waits for both and passes their
subtotals to the final query or rule. The verifier uses that same command.
A passing output check establishes the total for these inputs. It cannot tell
whether both workers ran on different cores at the same instant.

The [POL workflow](../../.github/workflows/pol-standalone.yml) runs all 880 checks
on pushes and pull requests touching apps/pol or the workflow, and on manual runs.
It runs independently of the portfolio deployment. Jobs upload the two JSON reports
for 14 days. The final job checks every case ID and the fingerprint of the generated
sources and expected outputs against the checked-out revision. Its Apple silicon job covers Assembly,
OCaml and Datalog. Ubuntu runs the other 13 languages and checks the Blood compiler
archive against its pinned SHA-256. The portfolio build checks every card against
the manifest and reruns C, C++, Python, JavaScript, Bash and SQLite on the build host.

`check-ui.mjs` checks that the highlighter neither
loses text nor leaks markup, and that each route renders content in a real browser (a thrown
error leaves the app empty, which the DOM check catches). The navigation routes are read from
`index.html` itself rather than listed by hand, so every entry in the top navigation is rendered
before the gate is green — a new link cannot be shipped unverified, and a stale one is reported.
Where a route has to show something that only its own data file can provide, the check looks for
that text in the rendered view rather than anywhere in the document, so the head and the footer
cannot satisfy it by accident. The checker prefers an already-installed Playwright headless Chromium binary, falls back to desktop Chrome, and accepts a `POL_CHROME` override. Each browser invocation uses a temporary profile, and a timed-out check is terminated without touching the user’s browser profile.

It also holds the identity contract, because a title that lives in two files will eventually
disagree with itself. The page is titled `POL - Programming Languages` — the portfolio convention
`<CODE> - <app name>`, the same shape every other app on the domain uses. `index.html` carries it
statically so the tab is right before any script runs, `app.js` re-applies it on every route, and
`check-ui.mjs` fails if the two strings differ.

The same check guards the icon set. Every app in the portfolio ships one dark rounded square with
a lime circle, one black glyph and its three-letter code; POL's glyph is a brace pair with a
single mark inside it. Three files carry it — `favicon.svg` (the scalable original),
`icon.png` and `apple-icon.png` (180×180, rendered from that SVG) — and `check-ui.mjs` fails if
any of them is missing, if a link stops being relative, if the PNGs stop being 180×180, or if the
SVG stops being self-contained (no script, no network reference, no raster payload) or drifts
away from the family palette (`#121310` / `#c8ff36`). The references stay relative (`./icon.png`)
because the same artifact is also served from a subpath, which an absolute `/icon.png` would
break — the deploy workflow enforces that too.

## Execution record for 2 January 2027

All 208 original examples and 672 additional inputs passed, for 880 checks in total.
The local split was 605 checks on macOS and 275 on Ubuntu.
Both report generation and merging reject missing or reduced programs.

| Host | Programs | Tools |
|---|---:|---|
| macOS arm64 | 143 | Apple Clang 21.0.0 (Assembly, C, C++), Blood 0.0.30, OpenJDK 27.0.1.1, .NET SDK 10.0.405, Python 3.15.3, Node.js 26.15.1, Bash 3.2.57, SQLite 3.54.0, Soufflé 2.5 (64-bit) |
| Ubuntu arm64 | 65 | rustc 1.75.0, Go 1.22.2, GHC 9.4.7, OCaml 5.3.0, SWI-Prolog 9.0.4 |

The [verification page](https://aserdargun.com/pol/?lang=en#/about) lists the recorded
version and host for each language. These results cover the supplied inputs only.

## Adding to it

**A task:** add an entry to the right `data/recipes-*.js` file, or make a new one and add a
`<script>` tag to `index.html` plus the filename to the concat list at the top of `app.js`.
Update the expected corpus dimensions in the verifier and tests.
Run `node tools/verify.mjs --only <taskId>` — it will tell you which languages are missing and
which snippets disagree with their declared output.

**A language:** add an object to `window.LANGUAGES` with the twelve axes from `window.AXES`,
add a tokenizer spec in `assets/highlight.js` and a runner to `tools/verify.mjs`, then
fill in the snippets, matrix cells and concept positions. Update the scope list, translations and tests.

## Running a copied program

- Save each example in its own directory under the filename in its command.
- Java's pattern switch needs JDK 21 or later. For C# use the [.NET 10 SDK file-based app mode](https://learn.microsoft.com/en-us/dotnet/core/sdk/file-based-apps).
- OCaml domains require OCaml 5. The SWI-Prolog command invokes `main` once.
- The snippets use [Soufflé file output](https://souffle-lang.github.io/directives). The variables example shows the 64-bit representation of the floating-point input.
- The assembly examples target **arm64 macOS** specifically: `_main`, `adrp`/`add` address pairs,
  and the Apple ABI rule that variadic arguments travel on the stack. A Linux/x86-64 version of
  the same programs is a different program.
- The SQL runs on SQLite, so the dialect is SQLite's (`printf`, `group_concat`, `||`). The Datalog
  is Soufflé syntax (`.decl`, `.output`, aggregates as `count : { … }`). Both are noted in the
  snippets themselves.

## Where the content comes from

This app is the practical companion to the two documents already in this repository:

- [programming-languages.md](programming-languages.md) · [Türkçe](programming-languages.tr.md) — which languages are still installable,
  how they are ranked, and what "still available" actually means
- [cs-coverage-assessment.md](cs-coverage-assessment.md) · [Türkçe](cs-coverage-assessment.tr.md) — the assessment that identified the
  blind spots this set was assembled to close: SQL for relational thinking, Haskell and OCaml for
  functional programming as a foundation, and Prolog and Datalog for logic and declarative search

Those documents explain *which* languages; this app shows *what the differences actually look like
in code*, with the similarities marked first at every step.

## Known limits, stated plainly

- Sixteen languages cannot cover every paradigm. Array languages (APL, J), homoiconic Lisp,
  actor runtimes (Erlang), hardware description languages and proof assistants are all absent, and
  their absence means this app cannot claim to show "everything programming has produced".
- Output checks establish the result for the stated input. They do not prove performance, scheduling or correctness for all inputs.
- Toolchain behaviour changes between versions. The Bash examples deliberately avoid bash 4+
  features because macOS still ships 3.2; on a modern Linux they could be written more shortly.
- The highlighter is a small scanner, not a parser. It is configured for the code in this
  repository, and a pathological input could in principle mis-tokenise (it will still be escaped,
  never injected as markup).
