/* ---------------------------------------------------------------------------
 * recipes-paradigms.js — tasks 9–10: higher-order functions, and sum types
 * with pattern matching. These two are where the paradigms separate most
 * sharply: what a language lets you pass around, and what it lets you model.
 * ------------------------------------------------------------------------- */
window.RECIPES_PARADIGMS = [
  {
    id: 'hof',
    group: 'Paradigms',
    title: 'Higher-order functions',
    prompt: 'Given the numbers 1, 2, 3, 4 produce the list with every value doubled, the sublist of even values, and the total sum. Print: doubled=[2,4,6,8] evens=[2,4] sum=10',
    why: 'The same list can be doubled, filtered or summed. Can we keep the traversal and change just the operation? Look for the value, code address or rule that makes each pass different.',
    takeaway: 'Compare what the caller can supply. A function, a predicate in Prolog or a code address in Assembly can change the operation performed at each step. The relational examples describe the transformation in expressions and rules. A tag in Soufflé selects one of the rules written in advance.',
    snippets: {
      asm: {
        file: 'hof.s', effort: 5,
        run: 'clang -arch arm64 hof.s -o hof && ./hof',
        code: `.text
    .globl _main
_main:
    stp  x29, x30, [sp, #-16]!
    mov  x29, sp
    sub  sp, sp, #16
    adrp x0, first@PAGE
    add  x0, x0, first@PAGEOFF
    bl   _printf
    adrp x0, twice@PAGE
    add  x0, x0, twice@PAGEOFF
    bl   fold
    adrp x0, second@PAGE
    add  x0, x0, second@PAGEOFF
    bl   _printf
    adrp x0, even@PAGE
    add  x0, x0, even@PAGEOFF
    bl   fold
    adrp x0, plus@PAGE
    add  x0, x0, plus@PAGEOFF
    bl   fold
    str  x0, [sp]
    adrp x0, last@PAGE
    add  x0, x0, last@PAGEOFF
    bl   _printf
    mov  w0, #0
    mov  sp, x29
    ldp  x29, x30, [sp], #16
    ret

// fold(step) starts at zero and calls step(acc, value) for each item.
fold:
    stp  x29, x30, [sp, #-16]!
    mov  x29, sp
    stp  x19, x20, [sp, #-16]!
    stp  x21, x22, [sp, #-16]!
    mov  x21, x0
    adrp x19, nums@PAGE
    add  x19, x19, nums@PAGEOFF
    adrp x20, numsEnd@PAGE
    add  x20, x20, numsEnd@PAGEOFF
    mov  x0, #0
Lstep:
    cmp  x19, x20
    b.hs Lreturn
    ldrsw x1, [x19], #4
    blr  x21                     // next accumulator returned in x0
    b    Lstep
Lreturn:
    ldp  x21, x22, [sp], #16
    ldp  x19, x20, [sp], #16
    ldp  x29, x30, [sp], #16
    ret

plus:
    add  x0, x0, x1
    ret
twice:
    lsl  x1, x1, #1
    b    emit
even:
    tbz  w1, #0, emit
    ret                          // skip odd values without changing x0

// For streaming map and filter, x0 records whether a comma is due.
emit:
    stp  x29, x30, [sp, #-16]!
    mov  x29, sp
    sub  sp, sp, #16
    str  x1, [sp]
    mov  x8, x0
    adrp x0, item@PAGE
    add  x0, x0, item@PAGEOFF
    cbnz x8, Lprint
    add  x0, x0, #1
Lprint:
    bl   _printf
    mov  x0, #1
    mov  sp, x29
    ldp  x29, x30, [sp], #16
    ret

    .data
    .p2align 2
nums:    .long 1, 2, 3, 4
numsEnd:
first:   .asciz "doubled=["
second:  .asciz "] evens=["
last:    .asciz "] sum=%ld\\n"
item:    .asciz ",%ld"`,
        expect: 'doubled=[2,4,6,8] evens=[2,4] sum=10',
        note: 'The same `fold` loop calls three different routines through `blr x21`. Doubling and filtering stream the list as they go. Their accumulator tracks commas. For addition it holds the running sum.'
      },
      c: {
        file: 'hof.c', effort: 3, 
        run: 'clang hof.c -o hof && ./hof',
        code: `#include <stdio.h>

int dbl(int x)        { return x * 2; }
int is_even(int x)    { return x % 2 == 0; }
int add(int a, int b) { return a + b; }

/* map, filter and fold: three loops that take a function pointer. */
void map(int *xs, int n, int (*f)(int)) {
    for (int i = 0; i < n; i++) xs[i] = f(xs[i]);
}
void filter(const int *xs, int n, int (*keep)(int), int *out, int *out_n) {
    *out_n = 0;
    for (int i = 0; i < n; i++) if (keep(xs[i])) out[(*out_n)++] = xs[i];
}
int fold(const int *xs, int n, int (*f)(int, int), int init) {
    int acc = init;
    for (int i = 0; i < n; i++) acc = f(acc, xs[i]);
    return acc;
}

void print_list(const int *xs, int n) {
    printf("[");
    for (int i = 0; i < n; i++) printf("%s%d", i ? "," : "", xs[i]);
    printf("]");
}

int main(void) {
    int xs[] = {1, 2, 3, 4};
    int n = sizeof xs / sizeof xs[0];
    int doubled[n ? n : 1], evens[n ? n : 1], n_evens;
    for (int i = 0; i < n; i++) doubled[i] = xs[i];
    map(doubled, n, dbl);
    filter(xs, n, is_even, evens, &n_evens);

    printf("doubled=");
    print_list(doubled, n);
    printf(" evens=");
    print_list(evens, n_evens);
    printf(" sum=%d\\n", fold(xs, n, add, 0));
    return 0;
}`,
        expect: 'doubled=[2,4,6,8] evens=[2,4] sum=10',
        note: 'Each loop takes a function pointer. Filtering can produce fewer values than it reads, so `out_n` records how many slots to print. A fold over an empty list returns its starting value.'
      },
      cpp: {
        file: 'hof.cpp', effort: 1, 
        run: 'clang++ -std=c++20 hof.cpp -o hof && ./hof',
        code: `#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

int main() {
    std::vector<int> xs = {1, 2, 3, 4};

    std::vector<int> doubled;
    std::transform(xs.begin(), xs.end(), std::back_inserter(doubled),
                   [](int n) { return n * 2; });

    std::vector<int> evens;
    std::copy_if(xs.begin(), xs.end(), std::back_inserter(evens),
                 [](int n) { return n % 2 == 0; });

    int sum = std::accumulate(xs.begin(), xs.end(), 0);

    std::cout << "doubled=[";
    for (std::size_t i = 0; i < doubled.size(); ++i) std::cout << (i ? "," : "") << doubled[i];
    std::cout << "] evens=[";
    for (std::size_t i = 0; i < evens.size(); ++i) std::cout << (i ? "," : "") << evens[i];
    std::cout << "] sum=" << sum << std::endl;
}`,
        expect: 'doubled=[2,4,6,8] evens=[2,4] sum=10',
        note: 'A lambda is an object with a call operator, and the algorithms take it by value — so a capture is copied into that object, and everything still inlines to the machine code a hand-written loop would produce.'
      },
      rust: {
        file: 'hof.rs', effort: 1, 
        run: 'rustc hof.rs -o hof && ./hof',
        code: `fn main() {
    let xs = vec![1, 2, 3, 4];

    let doubled: Vec<i32> = xs.iter().map(|n| n * 2).collect();
    let evens: Vec<i32> = xs.iter().copied().filter(|n| n % 2 == 0).collect();
    let sum: i32 = xs.iter().sum();

    let show = |v: &Vec<i32>| v.iter().map(|n| n.to_string()).collect::<Vec<_>>().join(",");
    println!("doubled=[{}] evens=[{}] sum={}", show(&doubled), show(&evens), sum);
}`,
        expect: 'doubled=[2,4,6,8] evens=[2,4] sum=10',
        note: 'Closures are anonymous types implementing Fn, FnMut or FnOnce, and iterator chains are zero-cost: each adapter compiles away. `collect()` is where the laziness stops and a real vector appears.'
      },
      blood: {
        file: 'hof.blood', effort: 1,
        run: 'blood run --offline hof.blood',
        code: `namespace hof

fn display(nums: Vec<i64>) -> str {
    std.text.join(nums.map { n => "$n" }, ",")
}

pub fn main()
    needs { std.sys.Stdio }
    fails { std.sys.IoError } {
    let nums: Vec<i64> = [1, 2, 3, 4]
    let doubled = nums.map { n => n * 2 }
    let evens = nums.filter { n => n % 2 == 0 }
    let total = nums.fold(0i64) { acc, n => acc + n }
    let a = display(doubled)
    let b = display(evens)
    let line = "doubled=[$a] evens=[$b] sum=$total\\n"
    std.sys.Stdio.write_out(line)?
}`,
        expect: 'doubled=[2,4,6,8] evens=[2,4] sum=10',
        note: 'Read the three closures as rules. `map` changes each value, `filter` keeps selected values and `fold` carries a running sum that starts at zero. All three read the original vector.'
      },
      go: {
        file: 'hof.go', effort: 2, 
        run: 'go run hof.go',
        code: `package main

import (
	"fmt"
	"strconv"
	"strings"
)

func mapInts(xs []int, f func(int) int) []int {
	out := make([]int, len(xs))
	for i, x := range xs {
		out[i] = f(x)
	}
	return out
}

func filterInts(xs []int, keep func(int) bool) []int {
	var out []int
	for _, x := range xs {
		if keep(x) {
			out = append(out, x)
		}
	}
	return out
}

func reduceInts(xs []int, f func(int, int) int, init int) int {
	acc := init
	for _, x := range xs {
		acc = f(acc, x)
	}
	return acc
}

// %v renders a slice as "[2 4 6 8]", so the joining is still on you.
func joinInts(xs []int) string {
	parts := make([]string, len(xs))
	for i, n := range xs {
		parts[i] = strconv.Itoa(n)
	}
	return strings.Join(parts, ",")
}

func main() {
	xs := []int{1, 2, 3, 4}
	fmt.Printf("doubled=[%s] evens=[%s] sum=%d\\n",
		joinInts(mapInts(xs, func(n int) int { return n * 2 })),
		joinInts(filterInts(xs, func(n int) bool { return n%2 == 0 })),
		reduceInts(xs, func(a, b int) int { return a + b }, 0))
}`,
        expect: 'doubled=[2,4,6,8] evens=[2,4] sum=10',
        note: 'Functions are values and closures exist, but the standard library deliberately ships no Map/Filter/Reduce — Go\'s answer to looping is a loop. Note that %v renders a slice as "[2 4 6 8]", so even the output has to be assembled by hand.'
      },
      java: {
        file: 'Hof.java', effort: 2, 
        run: 'java Hof.java',
        code: `import java.util.*;
import java.util.function.*;
import java.util.stream.*;

public class Hof {
    public static void main(String[] args) {
        List<Integer> xs = List.of(1, 2, 3, 4);

        BiFunction<List<Integer>, Function<Integer, Integer>, List<Integer>> mapFun =
                (list, f) -> list.stream().map(f).toList();
        BiFunction<List<Integer>, Predicate<Integer>, List<Integer>> filterFun =
                (list, keep) -> list.stream().filter(keep).toList();

        List<Integer> doubled = mapFun.apply(xs, n -> n * 2);
        List<Integer> evens = filterFun.apply(xs, n -> n % 2 == 0);
        int sum = xs.stream().mapToInt(Integer::intValue).sum();

        // List.toString() inserts ", " between elements, so join explicitly.
        System.out.printf("doubled=[%s] evens=[%s] sum=%d%n",
                doubled.stream().map(String::valueOf).collect(Collectors.joining(",")),
                evens.stream().map(String::valueOf).collect(Collectors.joining(",")),
                sum);
    }
}`,
        expect: 'doubled=[2,4,6,8] evens=[2,4] sum=10',
        note: 'The function types (Function, BiFunction, Predicate, Supplier) are interfaces with one abstract method, so a lambda fits them. That is why Java has no separate function type: it reused the interface it already had.'
      },
      csharp: {
        file: 'Program.cs', effort: 1,
        run: 'dotnet run Program.cs',
        code: `var xs = new List<int> { 1, 2, 3, 4 };

var doubled = xs.Select(n => n * 2).ToList();
var evens = xs.Where(n => n % 2 == 0).ToList();

// Method-group conversion: an existing method becomes a delegate.
int Double(int n) => n * 2;
var alsoDoubled = xs.Select(Double).ToList();

Console.WriteLine($"doubled=[{string.Join(",", doubled)}] evens=[{string.Join(",", evens)}] sum={xs.Sum()}");
Console.WriteLine($"method group works too: [{string.Join(",", alsoDoubled)}]");`,
        expect: ['doubled=[2,4,6,8] evens=[2,4] sum=10', 'method group works too: [2,4,6,8]'].join('\n'),
        note: 'Delegates (Func<T,R>) plus extension methods put the whole vocabulary on any IEnumerable. Note that LINQ is lazy until ToList: the query is described, not evaluated, until something asks for the values.'
      },
      python: {
        file: 'hof.py', effort: 1, 
        run: 'python3 hof.py',
        code: `xs = [1, 2, 3, 4]

doubled = list(map(lambda n: n * 2, xs))        # function-passing style
evens = [n for n in xs if n % 2 == 0]           # comprehension style
total = sum(xs)

print(f"doubled=[{','.join(map(str, doubled))}] evens=[{','.join(map(str, evens))}] sum={total}")`,
        expect: 'doubled=[2,4,6,8] evens=[2,4] sum=10',
        note: 'Python offers both idioms, and the culture prefers comprehensions because they are faster and read better. Note that `sum` is a built-in function, but `doubled` had to be joined by hand.'
      },
      js: {
        file: 'hof.js', effort: 1,
        run: 'node hof.js',
        code: `const xs = [1, 2, 3, 4];

const doubled = xs.map(n => n * 2);
const evens = xs.filter(n => n % 2 === 0);
const sum = xs.reduce((a, b) => a + b, 0);

console.log('doubled=[%s] evens=[%s] sum=%d', doubled.join(','), evens.join(','), sum);

// Chains read left to right, and closures keep the surrounding variables alive:
const oddDoubled = xs.filter(n => n % 2 !== 0).map(n => n * 2).reduce((a, b) => a + b, 0);
console.log('odd doubled total=%d', oddDoubled);`,
        expect: ['doubled=[2,4,6,8] evens=[2,4] sum=10', 'odd doubled total=8'].join('\n'),
        note: 'Arrays, Maps and Sets all carry these methods as ordinary properties, and every arrow function closes over its environment — which is why JavaScript feels functional despite being dynamically typed.'
      },
      bash: {
        file: 'hof.sh', effort: 4, expect: 'doubled=[2,4,6,8] evens=[2,4] sum=10',
        run: 'bash hof.sh',
        code: `#!/usr/bin/env bash
# A shell function cannot be "passed" — but its *name* can, and "$f" calls it.
apply() {                 # apply <function> <value>
  local f=$1 v=$2
  "$f" "$v"
}
double()  { echo $(( $1 * 2 )); }
is_even() { (( $1 % 2 == 0 )) && echo "$1"; }

nums=(1 2 3 4)
doubled=()
for n in "\${nums[@]}"; do doubled+=("$(apply double "$n")"); done

evens=()
total=0
for n in "\${nums[@]}"; do
  total=$((total + n))
  if out=$(apply is_even "$n"); then evens+=("$out"); fi
done

printf 'doubled=[%s] ' "$(IFS=,; echo "\${doubled[*]}")"
printf 'evens=[%s] sum=%d\\n' "$(IFS=,; echo "\${evens[*]}")" "$total"`,
        note: 'The shell\'s "function value" is its name: `"$f" "$v"` dispatches on a string. It works, but every call is a fresh command substitution with all the quoting and status-code hazards that implies — this is the limit of what strings-and-processes can express.'
      },
      sql: {
        file: 'hof.sql', effort: 3, 
        run: `sqlite3 :memory: < hof.sql`,
        code: `WITH xs(pos, n) AS (VALUES (1,1), (2,2), (3,3), (4,4)),
     doubled AS (SELECT n * 2 AS n FROM xs ORDER BY pos),
     evens AS (SELECT n FROM xs WHERE n % 2 = 0 ORDER BY pos)
SELECT 'doubled=[' || coalesce((SELECT group_concat(n, ',') FROM doubled), '')
    || '] evens=[' || coalesce((SELECT group_concat(n, ',') FROM evens), '')
    || '] sum=' || coalesce((SELECT sum(n) FROM xs), 0);`,
        expect: 'doubled=[2,4,6,8] evens=[2,4] sum=10',
        note: 'Map is a projection, filter is a WHERE clause and fold is an aggregate — the three verbs exist, but they are syntax rather than values, so you cannot store one in a variable or build a new one at runtime.'
      },
      haskell: {
        file: 'hof.hs', effort: 1, 
        run: 'runghc hof.hs',
        code: `xs :: [Int]
xs = [1, 2, 3, 4]

main :: IO ()
main = putStrLn $ "doubled=" ++ show (map (* 2) xs)
                ++ " evens=" ++ show (filter even xs)
                ++ " sum=" ++ show (foldr (+) 0 xs)`,
        expect: 'doubled=[2,4,6,8] evens=[2,4] sum=10',
        note: 'map, filter and fold are ordinary library functions over any list, `(* 2)` is a section (an operator partially applied), and Haskell happens to print lists in exactly the bracket format the task asked for.'
      },
      ocaml: {
        file: 'hof.ml', effort: 1, 
        run: 'ocaml hof.ml',
        code: `let xs = [1; 2; 3; 4]

(* A function that takes a function: idiomatic, not exotic. *)
let transform f xs = List.map f xs
let keep p xs = List.filter p xs

let () =
  Printf.printf "doubled=[%s] evens=[%s] sum=%d\\n"
    (String.concat "," (List.map string_of_int (transform (fun n -> n * 2) xs)))
    (String.concat "," (List.map string_of_int (keep (fun n -> n mod 2 = 0) xs)))
    (List.fold_left ( + ) 0 xs)`,
        expect: 'doubled=[2,4,6,8] evens=[2,4] sum=10',
        note: 'Functions are curried, so `keep (fun n -> n mod 2 = 0)` is already a complete transformation waiting for a list — the higher-order style falls out of the type system rather than being bolted on.'
      },
      prolog: {
        file: 'hof.pl', effort: 3, 
        run: 'swipl -q -g main -t halt hof.pl',
        code: `:- use_module(library(apply)).        % maplist/3 and friends
:- use_module(library(aggregate)).

main :-
    Xs = [1, 2, 3, 4],
    maplist(double, Xs, Doubled),     % pass a PREDICATE, not a function
    include(even, Xs, Evens),         % include/3 keeps what the goal proves
    aggregate_all(sum(N), member(N, Xs), Sum),
    atomic_list_concat(Doubled, ',', DTxt),
    atomic_list_concat(Evens, ',', ETxt),
    format("doubled=[~w] evens=[~w] sum=~w~n", [DTxt, ETxt, Sum]).

double(X, Y) :- Y is X * 2.
even(X) :- 0 is X mod 2.`,
        expect: 'doubled=[2,4,6,8] evens=[2,4] sum=10',
        note: 'maplist takes a *goal* and applies it, so the same call works with any predicate that has the right arity — including one assembled at runtime with =.. (univ). This is the most general form of the idea in the whole list.'
      },
      datalog: {
        file: 'hof.dl', effort: 4,
        run: 'souffle hof.dl',
        code: `// Keep positions so repeated input values have separate rows.
.decl item(pos:number, n:number)
item(1, 1). item(2, 2). item(3, 3). item(4, 4).

// An operation tag selects a rule. Guard the filter by parity.
.type Op = Twice {} | Even {}
.decl apply(op:Op, pos:number, value:number)
apply($Twice(), i, 2 * n) :- item(i, n).
apply($Even(), i, n) :- item(i, n), n % 2 = 0.

.decl total(value:number)
total(s) :- s = sum n : { item(_, n) }.

// Gather retained rows in input order, skipping filtered positions.
.decl prefix(op:Op, pos:number, text:symbol)
prefix($Twice(), 0, "").
prefix($Even(), 0, "").
prefix(op, i, to_string(n)) :-
    prefix(op, j, ""), i = j + 1, apply(op, i, n).
prefix(op, i, cat(s, ",", to_string(n))) :-
    prefix(op, j, s), s != "", i = j + 1, apply(op, i, n).
prefix(op, i, s) :-
    prefix(op, j, s), i = j + 1, item(i, _), !apply(op, i, _).

.decl result(line:symbol)
result(cat("doubled=[", a, "] evens=[", b, "] sum=", to_string(s))) :-
    endPos = count : { item(_, _) },
    prefix($Twice(), endPos, a), prefix($Even(), endPos, b), total(s).
.output result`,
        expect: 'result.csv\ndoubled=[2,4,6,8] evens=[2,4] sum=10',
        note: 'An operation tag selects the doubling or filtering rule. Positions preserve order and duplicates. The `sum` aggregate folds the original numbers. Tags select from a fixed set of rules here, so the caller cannot pass an arbitrary closure.'
      }
    }
  },

  {
    id: 'adt',
    group: 'Paradigms',
    title: 'Sum types and pattern matching',
    prompt: 'Model a shape that is either a circle with a radius or a rectangle with a width and a height. Compute the area of circle(2) and rectangle(3,4), and treat an unrecognised shape as 0. Use 3.14159 for pi. Print: circle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
    why: 'Data modelling is the decision that ages worst. A shape is exactly one of two things, and the way a language expresses "exactly one of" determines whether the compiler can help you: whether you can forget a case, whether you can construct an impossible value, and whether adding a third shape breaks your program at build time or at three in the morning.',
    takeaway: 'Which shape supplies which fields, and who checks that every case is covered? Rust checks exhaustive matches. GHC and OCaml can warn about missing patterns. Soufflé carries dimensions in typed variants. In Bash and Assembly the programmer must keep the tag and the dimensions consistent.',
    snippets: {
      asm: {
        file: 'adt.s', effort: 5,
        run: 'clang -arch arm64 adt.s -o adt && ./adt',
        code: `.text
    .globl _main
_main:
    stp  x29, x30, [sp, #-16]!
    mov  x29, sp
    sub  sp, sp, #32
    adrp x0, circle@PAGE
    add  x0, x0, circle@PAGEOFF
    bl   area
    str  d0, [sp]
    adrp x0, rectangle@PAGE
    add  x0, x0, rectangle@PAGEOFF
    bl   area
    str  d0, [sp, #8]
    adrp x0, unknown@PAGE
    add  x0, x0, unknown@PAGEOFF
    bl   area
    str  d0, [sp, #16]
    adrp x0, fmt@PAGE
    add  x0, x0, fmt@PAGEOFF
    bl   _printf
    mov  w0, #0
    mov  sp, x29
    ldp  x29, x30, [sp], #16
    ret

// Read the tag before accessing any payload.
area:
    ldr  x8, [x0]
    cbz  x8, Lcircle
    cmp  x8, #1
    b.eq Lrect
    fmov d0, #0.0
    ret
Lcircle:
    ldr  d0, [x0, #8]
    fmul d0, d0, d0
    adrp x8, pi@PAGE
    ldr  d1, [x8, pi@PAGEOFF]
    fmul d0, d0, d1
    ret
Lrect:
    ldp  d0, d1, [x0, #8]
    fmul d0, d0, d1
    ret

    .data
    .p2align 3
circle:    .quad 0
           .double 2.0
rectangle: .quad 1
           .double 3.0, 4.0
unknown:   .quad 99
pi:        .double 3.14159
fmt:       .asciz "circle(2)=%.2f rect(3,4)=%.2f unknown=%.2f\\n"`,
        expect: 'circle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
        note: 'The first word in each record selects the meaning of the following dimensions. All three calls enter `area`. Tag 99 takes the unknown branch, which returns zero without reading a radius or width.'
      },
      c: {
        file: 'adt.c', effort: 3, 
        run: 'clang adt.c -o adt && ./adt',
        code: `#include <stdio.h>

enum shape_kind { SHAPE_CIRCLE, SHAPE_RECT, SHAPE_UNKNOWN };

struct shape {
    enum shape_kind kind;
    union {
        double radius;                  /* valid when kind == SHAPE_CIRCLE */
        struct { double w, h; } rect;   /* valid when kind == SHAPE_RECT  */
    } as;
};

double area(struct shape s) {
    switch (s.kind) {
        case SHAPE_CIRCLE:  return 3.14159 * s.as.radius * s.as.radius;
        case SHAPE_RECT:    return s.as.rect.w * s.as.rect.h;
        case SHAPE_UNKNOWN: break;
    }
    return 0.0;                          /* the compiler makes you write this */
}

int main(void) {
    struct shape circle = {SHAPE_CIRCLE, .as.radius = 2.0};
    struct shape rect   = {SHAPE_RECT,   .as.rect = {3.0, 4.0}};
    struct shape other  = {SHAPE_UNKNOWN, .as.radius = 0};

    printf("circle(2)=%.2f rect(3,4)=%.2f unknown=%.2f\\n",
           area(circle), area(rect), area(other));
    return 0;
}`,
        expect: 'circle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
        note: 'The tagged union is the machine-level truth that Haskell, Rust and OCaml dress up with syntax. The cost is visible: nothing stops you reading `as.rect` from a circle, and a missing case is an `if` you must remember rather than an error.'
      },
      cpp: {
        file: 'adt.cpp', effort: 3, 
        run: 'clang++ -std=c++20 adt.cpp -o adt && ./adt',
        code: `#include <iomanip>
#include <iostream>
#include <type_traits>
#include <variant>

struct Circle  { double r; };
struct Rect    { double w, h; };
struct Unknown {};

using Shape = std::variant<Circle, Rect, Unknown>;

double area(const Shape &s) {
    return std::visit([](const auto &shape) -> double {
        using T = std::decay_t<decltype(shape)>;
        if constexpr (std::is_same_v<T, Circle>)    return 3.14159 * shape.r * shape.r;
        else if constexpr (std::is_same_v<T, Rect>) return shape.w * shape.h;
        else                                       return 0.0;
    }, s);
}

int main() {
    std::cout << std::fixed << std::setprecision(2)
              << "circle(2)=" << area(Shape{Circle{2.0}})
              << " rect(3,4)=" << area(Shape{Rect{3.0, 4.0}})
              << " unknown=" << area(Shape{Unknown{}}) << std::endl;
}`,
        expect: 'circle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
        note: 'std::visit requires the visitor to be callable for every alternative at compile time. A generic catch-all can accept a new alternative without implementing its intended behavior; type coverage is not a proof of semantic completeness.'
      },
      rust: {
        file: 'adt.rs', effort: 1, 
        run: 'rustc adt.rs -o adt && ./adt',
        code: `enum Shape {
    Circle(f64),
    Rect(f64, f64),
    Unknown,
}

fn area(shape: &Shape) -> f64 {
    match shape {
        Shape::Circle(r) => 3.14159 * r * r,
        Shape::Rect(w, h) => w * h,
        Shape::Unknown => 0.0,
    }   // delete any arm and this stops compiling
}

fn main() {
    let shapes = [Shape::Circle(2.0), Shape::Rect(3.0, 4.0), Shape::Unknown];
    println!("circle(2)={:.2} rect(3,4)={:.2} unknown={:.2}",
             area(&shapes[0]), area(&shapes[1]), area(&shapes[2]));
}`,
        expect: 'circle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
        note: 'An enum carries data and match must be exhaustive. Adding a Triangle variant breaks this function at compile time, with the file and line in the error — that is the whole argument for sum types in one sentence.'
      },
      blood: {
        file: 'adt.blood', effort: 2,
        run: 'blood run --offline adt.blood',
        code: `namespace adt

enum Shape {
    Circle(f64),
    Rect(f64, f64),
    Unknown
}

fn area(shape: Shape) -> f64 {
    match shape {
        .Circle(r) => 3.14159 * r * r,
        .Rect(w, h) => w * h,
        .Unknown => 0.0
    }
}

fn show_area(shape: Shape) -> str {
    std.text.fmt_f64_fixed(area(shape), 2)
}

pub fn main()
    needs { std.sys.Stdio }
    fails { std.sys.IoError } {
    let a = show_area(.Circle(2.0))
    let b = show_area(.Rect(3.0, 4.0))
    let c = show_area(.Unknown)
    let line = "circle(2)=$a rect(3,4)=$b unknown=$c\\n"
    std.sys.Stdio.write_out(line)?
}`,
        expect: 'circle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
        note: 'The shape determines which measurements exist. `match` covers every variant, including `Unknown`. Add a triangle to the enum and the compiler asks for a new case. Rounding happens only for display.'
      },
      go: {
        file: 'adt.go', effort: 3, 
        run: 'go run adt.go',
        code: `package main

import "fmt"

// Go has no sum types. An interface with a private method is the idiom:
// only types in this package can satisfy it, so the set is closed in practice.
type Shape interface{ isShape() }

type Circle struct{ R float64 }
type Rect struct{ W, H float64 }
type Unknown struct{}

func (Circle) isShape()  {}
func (Rect) isShape()    {}
func (Unknown) isShape() {}

func area(s Shape) float64 {
	switch v := s.(type) {          // the type switch: closest thing to match
	case Circle:
		return 3.14159 * v.R * v.R
	case Rect:
		return v.W * v.H
	default:
		return 0
	}
}

func main() {
	fmt.Printf("circle(2)=%.2f rect(3,4)=%.2f unknown=%.2f\\n",
		area(Circle{2}), area(Rect{3, 4}), area(Unknown{}))
}`,
        expect: 'circle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
        note: 'It works, and a new shape is silently absorbed by the `default` branch — the compiler says nothing. Go considers that an acceptable price for simplicity; the functional camp considers it the exact problem the feature was invented to solve.'
      },
      java: {
        file: 'Shapes.java', effort: 2, 
        run: 'java Shapes.java',
        code: `public class Shapes {
    sealed interface Shape permits Circle, Rect, Unknown {}
    record Circle(double r) implements Shape {}
    record Rect(double w, double h) implements Shape {}
    record Unknown() implements Shape {}

    static double area(Shape s) {
        return switch (s) {                      // no default needed: it must be total
            case Circle c  -> 3.14159 * c.r() * c.r();
            case Rect r    -> r.w() * r.h();
            case Unknown u -> 0.0;
        };
    }

    public static void main(String[] args) {
        System.out.printf(java.util.Locale.ROOT, "circle(2)=%.2f rect(3,4)=%.2f unknown=%.2f%n",
                area(new Circle(2)), area(new Rect(3, 4)), area(new Unknown()));
    }
}`,
        expect: 'circle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
        note: 'The object-oriented route to the same guarantee: `sealed` closes the hierarchy, records carry the data, and a switch over patterns must cover every permitted type. Java 21 made this idiom real, and it is the biggest change to the language since generics.'
      },
      csharp: {
        file: 'Program.cs', effort: 1, 
        run: 'dotnet run Program.cs',
        code: `double Area(Shape s) => s switch {
    Circle c => 3.14159 * c.R * c.R,
    Rect r   => r.W * r.H,
    _        => 0.0,            // where the "unknown" case lives
};

Console.WriteLine(FormattableString.Invariant(
    $"circle(2)={Area(new Circle(2)):F2} rect(3,4)={Area(new Rect(3, 4)):F2} unknown={Area(new Other()):F2}"));

abstract record Shape;
record Circle(double R) : Shape;
record Rect(double W, double H) : Shape;
record Other : Shape;`,
        expect: 'circle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
        note: 'Records give value semantics and deconstruction for free, and the switch expression covers the known patterns. Because the hierarchy is not sealed, the compiler cannot prove totality — hence the `_` arm.'
      },
      python: {
        file: 'adt.py', effort: 2, 
        run: 'python3 adt.py',
        code: `from dataclasses import dataclass
from typing import Union

@dataclass(frozen=True)
class Circle:
    r: float

@dataclass(frozen=True)
class Rect:
    w: float
    h: float

Shape = Union[Circle, Rect, str]        # the "unknown" case is anything else

def area(shape: Shape) -> float:
    match shape:                        # structural pattern matching, 3.10+
        case Circle(r):  return 3.14159 * r * r
        case Rect(w, h): return w * h
        case _:          return 0.0

print(f"circle(2)={area(Circle(2)):.2f} rect(3,4)={area(Rect(3, 4)):.2f} "
      f"unknown={area('hexagon'):.2f}")`,
        expect: 'circle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
        note: 'Dataclasses plus `match` give the syntax of a sum type without the guarantee: matching happens at runtime, an unrecognised shape silently hits `case _`, and a typo in a class name is a complaint from a type checker rather than an error from the interpreter.'
      },
      js: {
        file: 'adt.js', effort: 2, 
        run: 'node adt.js',
        code: `// There is no sum type. The tag is a property, and matching is a switch.
const circle = { kind: 'circle', r: 2 };
const rect = { kind: 'rect', w: 3, h: 4 };
const other = { kind: 'blob' };

function area(shape) {
  switch (shape.kind) {
    case 'circle': return 3.14159 * shape.r ** 2;
    case 'rect':   return shape.w * shape.h;
    default:       return 0;
  }
}

console.log('circle(2)=%s rect(3,4)=%s unknown=%s',
  area(circle).toFixed(2), area(rect).toFixed(2), area(other).toFixed(2));

// TypeScript approximates this with discriminated unions; the runtime
// behaviour above is what they compile to.`,
        expect: 'circle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
        note: 'A tag plus a switch is the C idiom again, with one difference: the object can carry anything in any branch, so there is no shape of data for a checker to compare against.'
      },
      bash: {
        file: 'adt.sh', effort: 4,
        run: 'bash adt.sh',
        code: `#!/usr/bin/env bash
set -eu

# The first argument selects a shape. The rest are its dimensions.
area() {
  local units cents
  case "$1" in
    circle) units=$((314159 * $2 * $2)) ;;
    rect)   units=$((100000 * $2 * $3)) ;;
    *)      units=0 ;;
  esac
  # All dimensions here are nonnegative integers.
  cents=$(((units + 500) / 1000))
  printf '%d.%02d' "$((cents / 100))" "$((cents % 100))"
}

printf 'circle(2)=%s rect(3,4)=%s unknown=%s\\n' \\
  "$(area circle 2)" "$(area rect 3 4)" "$(area other)"`,
        expect: 'circle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
        note: 'The first argument is a tag. The `case` branches interpret the remaining arguments as dimensions. For these small whole numbers, Bash can keep five decimal places by scaling by 100000 and rounding once to cents.'
      },
      sql: {
        file: 'adt.sql', effort: 2, 
        run: `sqlite3 :memory: < adt.sql`,
        code: `-- A variant is a row: the discriminant is a column, the payload more columns.
WITH shapes(kind, a, b) AS (
  VALUES ('circle', 2.0, NULL), ('rect', 3.0, 4.0), ('blob', NULL, NULL)
)
SELECT 'circle(2)=' || printf('%.2f', (SELECT 3.14159 * a * a FROM shapes WHERE kind = 'circle'))
    || ' rect(3,4)=' || printf('%.2f', (SELECT a * b FROM shapes WHERE kind = 'rect'))
    || ' unknown=' || printf('%.2f', COALESCE((SELECT a * b FROM shapes WHERE kind = 'blob'), 0.0))
    AS result;`,
        expect: 'circle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
        note: 'CASE and a kind column do the work of pattern matching, and the unknown case arrives naturally as NULL, which COALESCE turns into zero. A CHECK constraint tying tag to payload is the database version of exhaustiveness.'
      },
      haskell: {
        file: 'adt.hs', effort: 1, 
        run: 'runghc adt.hs',
        code: `import Numeric (showFFloat)

data Shape
  = Circle Double
  | Rect Double Double
  | Unknown
  deriving Show

area :: Shape -> Double
area (Circle r) = 3.14159 * r * r
area (Rect w h) = w * h
area Unknown    = 0

fmt :: Double -> String
fmt x = showFFloat (Just 2) x ""

main :: IO ()
main = putStrLn $ "circle(2)=" ++ fmt (area (Circle 2))
                ++ " rect(3,4)=" ++ fmt (area (Rect 3 4))
                ++ " unknown=" ++ fmt (area Unknown)`,
        expect: 'circle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
        note: 'Algebraic data types name the alternatives. GHC can report incomplete patterns with -Wincomplete-patterns; -Werror=incomplete-patterns makes that diagnostic a build error.'
      },
      ocaml: {
        file: 'adt.ml', effort: 1, 
        run: 'ocaml adt.ml',
        code: `type shape =
  | Circle of float
  | Rect of float * float
  | Unknown

let area = function
  | Circle r -> 3.14159 *. r *. r
  | Rect (w, h) -> w *. h
  | Unknown -> 0.

let () =
  Printf.printf "circle(2)=%.2f rect(3,4)=%.2f unknown=%.2f\\n"
    (area (Circle 2.)) (area (Rect (3., 4.))) (area Unknown)`,
        expect: 'circle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
        note: 'The `function` keyword is a pattern match over the argument, and a missing case produces a warning that names the cases you forgot. This is the feature Rust inherited most directly.'
      },
      prolog: {
        file: 'adt.pl', effort: 2, 
        run: 'swipl -q -g main -t halt adt.pl',
        code: `%% The clauses ARE the pattern match: each head discriminates on shape.
area(circle(R), A)  :- A is 3.14159 * R * R.
area(rect(W, H), A) :- A is W * H.
area(_, 0).                          % catch-all: the "unknown" shape

main :-
    area(circle(2), A1),
    area(rect(3, 4), A2),
    area(hexagon, A3),
    format("circle(2)=~2f rect(3,4)=~2f unknown=~2f~n", [A1, A2, A3]).`,
        expect: 'circle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
        note: 'Matching is not a statement here, it is the definition of the predicate: Prolog tries each clause head in order and the first that unifies wins. `hexagon` matches the third clause because a variable matches anything.'
      },
      datalog: {
        file: 'adt.dl', effort: 4,
        run: 'souffle adt.dl',
        code: `.type Shape = Circle {r:float} | Rect {w:float, h:float} | Unknown {}
.decl shape(id:number, data:Shape)
shape(1, $Circle(2.0)).
shape(2, $Rect(3.0, 4.0)).
shape(3, $Unknown()).

.decl area(id:number, value:float)
area(i, 3.14159 * r * r) :- shape(i, $Circle(r)).
area(i, w * h)            :- shape(i, $Rect(w, h)).
area(i, 0.0)              :- shape(i, $Unknown()).

// Round once and retain two decimal places, including 0.00.
.decl display(id:number, text:symbol)
display(i, cat(to_string(c / 100), ".", digits)) :-
    area(i, a), c = to_number(a * 100.0 + 0.5),
    digits = substr(to_string(100 + c % 100), 1, 2).

.decl result(line:symbol)
result(cat("circle(2)=", a, " rect(3,4)=", b, " unknown=", c)) :-
    display(1, a), display(2, b), display(3, c).
.output result`,
        expect: 'result.csv\ncircle(2)=12.57 rect(3,4)=12.00 unknown=0.00',
        note: 'A Soufflé algebraic data type carries the dimensions with each shape. A matching rule extracts only the fields it needs. The third variant, `$Unknown()`, has no fields and yields zero.'
      }
    }
  }
];
