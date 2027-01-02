/* ---------------------------------------------------------------------------
 * recipes-data.js — tasks 5–8: recursion, collections, sorting, text.
 * ------------------------------------------------------------------------- */
window.RECIPES_DATA = [
  {
    id: 'factorial',
    group: 'Data & Algorithms',
    title: 'Recursion',
    prompt: 'Compute 5! twice: once with a function that calls itself, and once with a loop. Print: factorial(5)=120 iterative(5)=120',
    why: 'Recursion is where the two halves of programming meet: the mathematical definition and the machine that has to run it. This task shows how each language expresses a self-calling function, and what it costs — a stack frame, a tail call, a fixpoint, or nothing at all because the pattern is hidden inside the standard library.',
    takeaway: 'Recursive functions need a base case and a smaller subproblem. Tail-call optimization and stack use depend on the language and implementation. SQL and Soufflé derive rows through recursive rules; Prolog uses predicate calls and backtracking. Classical finite-domain Datalog terminates, but the Soufflé arithmetic here needs an explicit bound.',
    snippets: {
      asm: {
        file: 'factorial.s', effort: 5,
        run: 'clang -arch arm64 factorial.s -o factorial && ./factorial',
        code: `    .section __TEXT,__text
    .globl _main
_main:
    stp   x29, x30, [sp, #-16]!
    sub   sp, sp, #32                // two variadic slots
    mov   w0, #5
    bl    _fact_rec                  // factorial by recursion
    mov   w19, w0
    mov   w0, #5
    bl    _fact_it                   // factorial by iteration
    mov   w20, w0
    str   x19, [sp]
    str   x20, [sp, #8]
    adrp  x0, fmt@PAGE
    add   x0, x0, fmt@PAGEOFF
    bl    _printf
    add   sp, sp, #32
    mov   w0, #0
    ldp   x29, x30, [sp], #16
    ret

// Each recursive call gets a frame of its own: 32 bytes for the saved
// frame pointer, the return address, and n itself.
_fact_rec:
    cmp   w0, #1
    b.le  fr_base
    stp   x29, x30, [sp, #-32]!
    str   w0, [sp, #16]              // save n across the recursive call
    sub   w0, w0, #1                 // the "smaller problem"
    bl    _fact_rec
    ldr   w1, [sp, #16]              // get n back
    mul   w0, w0, w1                 // combine: n * f(n-1)
    ldp   x29, x30, [sp], #32
    ret
fr_base:
    mov   w0, #1
    ret

// Iteration needs no frames: one loop and one register.
_fact_it:
    mov   w1, #1                     // accumulator
fit_loop:
    cmp   w0, #1
    b.le  fit_done
    mul   w1, w1, w0
    sub   w0, w0, #1
    b     fit_loop
fit_done:
    mov   w0, w1
    ret

    .section __DATA,__data
fmt:  .asciz "factorial(5)=%d iterative(5)=%d\\n"`,
        expect: 'factorial(5)=120 iterative(5)=120',
        note: 'The recursive version is not free: every call pushes a 32-byte frame and the stack grows with n. The iterative version keeps everything in two registers — this is the trade-off that every language above is making for you.'
      },
      c: {
        file: 'factorial.c', effort: 1,
        run: 'clang factorial.c -o factorial && ./factorial',
        code: `#include <stdio.h>

int fact_rec(int n) {
    if (n <= 1) return 1;
    return n * fact_rec(n - 1);
}

int fact_it(int n) {
    int acc = 1;
    for (; n > 1; n--) acc *= n;
    return acc;
}

int main(void) {
    printf("factorial(5)=%d iterative(5)=%d\\n", fact_rec(5), fact_it(5));
    return 0;
}`,
        expect: 'factorial(5)=120 iterative(5)=120',
        note: 'Both forms are equally available. The compiler may or may not turn the recursion into a loop — C promises nothing about tail calls, so deep recursion is a stack-overflow risk.'
      },
      cpp: {
        file: 'factorial.cpp', effort: 1,
        run: 'clang++ -std=c++20 factorial.cpp -o factorial && ./factorial',
        code: `#include <iostream>
#include <numeric>
#include <vector>

int fact_rec(int n) { return n <= 1 ? 1 : n * fact_rec(n - 1); }

int fact_fold(int n) {
    std::vector<int> factors;
    for (int i = 2; i <= n; ++i) factors.push_back(i);
    return std::accumulate(factors.begin(), factors.end(), 1, std::multiplies<int>());
}

int main() {
    std::cout << "factorial(5)=" << fact_rec(5)
              << " iterative(5)=" << fact_fold(5) << std::endl;
}`,
        expect: 'factorial(5)=120 iterative(5)=120',
        note: 'The iterative half is written as a fold over a range — C++ borrowing the functional shape through <numeric> rather than writing a loop.'
      },
      rust: {
        file: 'factorial.rs', effort: 2,
        run: 'rustc factorial.rs -o factorial && ./factorial',
        code: `fn fact_rec(n: u32) -> u32 {
    if n <= 1 { 1 } else { n * fact_rec(n - 1) }
}

fn fact_fold(n: u32) -> u32 {
    (2..=n).product()          // product() is a fold over the range
}

fn main() {
    println!("factorial(5)={} iterative(5)={}", fact_rec(5), fact_fold(5));
}`,
        expect: 'factorial(5)=120 iterative(5)=120',
        note: 'Rust will not guarantee tail-call optimisation either — deep recursion can still overflow the stack, so the idiomatic answer is an iterator. The compiler did check that n cannot be negative.'
      },
      blood: {
        file: 'factorial.blood', effort: 1,
        run: 'blood run --offline factorial.blood',
        code: `namespace factorial

fn factorial(n: u64) -> u64 {
    if n < 2 { 1 } else { n * factorial(n - 1) }
}

fn iterative(n: u64) -> u64 {
    let product: u64 = 1
    for i in 1..=n { product = product * i }
    product
}

pub fn main()
    needs { std.sys.Stdio }
    fails { std.sys.IoError } {
    let a = factorial(5)
    let b = iterative(5)
    let line = "factorial(5)=$a iterative(5)=$b\\n"
    std.sys.Stdio.write_out(line)?
}`,
        expect: 'factorial(5)=120 iterative(5)=120',
        note: 'The recursive call waits for the smaller product. The loop keeps one running product. Both return 1 for zero. With `u64` the largest factorial that fits is 20!.'
      },
      go: {
        file: 'factorial.go', effort: 1,
        run: 'go run factorial.go',
        code: `package main

import "fmt"

func factRec(n int) int {
	if n <= 1 {
		return 1
	}
	return n * factRec(n-1)
}

func factIt(n int) int {
	acc := 1
	for i := 2; i <= n; i++ {
		acc *= i
	}
	return acc
}

func main() {
	fmt.Printf("factorial(5)=%d iterative(5)=%d\\n", factRec(5), factIt(5))
}`,
        expect: 'factorial(5)=120 iterative(5)=120',
        note: 'Go also refuses to promise tail-call optimisation; the idiom is a plain loop. Note that a goroutine\'s stack grows dynamically, so recursion is less likely to blow up than in C.'
      },
      java: {
        file: 'Factorial.java', effort: 2,
        run: 'java Factorial.java',
        code: `public class Factorial {
    static int factRec(int n) {
        return n <= 1 ? 1 : n * factRec(n - 1);
    }

    static int factIt(int n) {
        int acc = 1;
        for (int i = 2; i <= n; i++) acc *= i;
        return acc;
    }

    public static void main(String[] args) {
        System.out.printf("factorial(5)=%d iterative(5)=%d%n", factRec(5), factIt(5));
    }
}`,
        expect: 'factorial(5)=120 iterative(5)=120',
        note: 'Ordinary Java calls have no portable tail-call optimization guarantee; deep recursion can overflow the stack. The iterative form avoids that dependency.'
      },
      csharp: {
        file: 'Program.cs', effort: 1,
        run: 'dotnet run Program.cs',
        code: `int FactRec(int n) => n <= 1 ? 1 : n * FactRec(n - 1);
int FactIt(int n) => Enumerable.Range(2, Math.Max(0, n - 1)).Aggregate(1, (a, b) => a * b);

Console.WriteLine($"factorial(5)={FactRec(5)} iterative(5)={FactIt(5)}");`,
        expect: 'factorial(5)=120 iterative(5)=120',
        note: 'The iterative version is expressed as an Aggregate over a generated range — LINQ again hiding the loop, in the same way the C++ version hid it in std::accumulate.'
      },
      python: {
        file: 'factorial.py', effort: 1,
        run: 'python3 factorial.py',
        code: `def fact_rec(n):
    if n <= 1:
        return 1
    return n * fact_rec(n - 1)

def fact_it(n):
    acc = 1
    for i in range(2, n + 1):
        acc *= i
    return acc

print(f"factorial(5)={fact_rec(5)} iterative(5)={fact_it(5)}")
print("recursion limit is", __import__("sys").getrecursionlimit())`,
        expect: ['factorial(5)=120 iterative(5)=120', 'recursion limit is 1000'].join('\n'),
        note: 'No tail-call optimisation and a hard recursion limit (1000 by default): recursion in Python is a technique for small problems, and a loop or functools.reduce for larger ones.'
      },
      js: {
        file: 'factorial.js', effort: 2,
        run: 'node factorial.js',
        code: `function factRec(n) {
  return n <= 1 ? 1 : n * factRec(n - 1);
}

function factIt(n) {
  let acc = 1;
  for (let i = 2; i <= n; i++) acc *= i;
  return acc;
}

console.log('factorial(5)=%d iterative(5)=%d', factRec(5), factIt(5));
console.log('stack depth is limited; the engine throws RangeError, not a crash');`,
        expect: ['factorial(5)=120 iterative(5)=120',
                 'stack depth is limited; the engine throws RangeError, not a crash'].join('\n'),
        note: 'Proper tail calls exist in the specification but are only implemented where the engine chooses; a runaway recursion throws a catchable RangeError instead of corrupting memory.'
      },
      bash: {
        file: 'factorial.sh', effort: 3,
        run: 'bash factorial.sh',
        code: `#!/usr/bin/env bash
fact_rec() {                       # recursion works, each call is a shell frame
  local n=$1
  if (( n <= 1 )); then
    echo 1
  else
    local sub
    sub=$(fact_rec $(( n - 1 )))
    echo $(( n * sub ))
  fi
}

fact_it() {
  local n=$1 acc=1
  while (( n > 1 )); do
    acc=$(( acc * n ))
    n=$(( n - 1 ))
  done
  echo "$acc"
}

printf 'factorial(5)=%s iterative(5)=%s\\n' "$(fact_rec 5)" "$(fact_it 5)"`,
        expect: 'factorial(5)=120 iterative(5)=120',
        note: 'Both work, but the recursive version spawns a command substitution per level — in a shell, the cost of a "function call" is measured in processes, so the loop is the right answer in practice.'
      },
      sql: {
        file: 'factorial.sql', effort: 3,
        run: 'sqlite3 :memory: < factorial.sql',
        code: `WITH RECURSIVE
  -- Build factorials from the base case f(0) = 1.
  fact(n, value) AS (
    VALUES (0, 1)
    UNION ALL
    SELECT n + 1, (n + 1) * value FROM fact WHERE n < 5
  ),
  -- Model a loop with a decreasing counter and a running product.
  steps(remaining, acc) AS (
    VALUES (5, 1)
    UNION ALL
    SELECT remaining - 1, acc * remaining FROM steps WHERE remaining > 0
  )
SELECT 'factorial(5)=' || value || ' iterative(5)=' || acc
FROM fact, steps WHERE n = 5 AND remaining = 0;`,
        expect: 'factorial(5)=120 iterative(5)=120',
        note: 'The first CTE builds factorials from 0 up to 5. The second models a loop by counting down from 5 while updating the accumulator. Both use recursive SQL and produce independent results.'
      },
      haskell: {
        file: 'factorial.hs', effort: 1,
        run: 'runghc factorial.hs',
        code: `factRec :: Integer -> Integer
factRec 0 = 1                       -- pattern matching on the base case
factRec n = n * factRec (n - 1)

-- Tail recursion with an accumulator: constant stack space.
factAcc :: Integer -> Integer
factAcc n = go n 1
  where go 0 acc = acc
        go k acc = go (k - 1) (k * acc)

main :: IO ()
main = putStrLn $ "factorial(5)=" ++ show (factRec 5)
                ++ " iterative(5)=" ++ show (factAcc 5)`,
        expect: 'factorial(5)=120 iterative(5)=120',
        note: 'Recursion is the normal way to repeat, and GHC optimises the accumulator form into a loop. Note also that Integer is arbitrary precision: factRec 100 would be exact, not overflowed.'
      },
      ocaml: {
        file: 'factorial.ml', effort: 1,
        run: 'ocaml factorial.ml',
        code: `let rec fact_rec n = if n <= 1 then 1 else n * fact_rec (n - 1)

(* Tail-recursive version: OCaml does guarantee the optimisation. *)
let fact_acc n =
  let rec go k acc = if k <= 1 then acc else go (k - 1) (k * acc) in
  go n 1

let () =
  Printf.printf "factorial(5)=%d iterative(5)=%d\\n" (fact_rec 5) (fact_acc 5)`,
        expect: 'factorial(5)=120 iterative(5)=120',
        note: '`let rec` marks a function as recursive — without it the name is not in scope inside its own body. OCaml compiles tail calls to jumps, so fact_acc runs in constant stack.'
      },
      prolog: {
        file: 'factorial.pl', effort: 2,
        run: 'swipl -q -g main -t halt factorial.pl',
        code: `%% Two clauses: the base case, then the recursive one.
fact(0, 1).
fact(N, F) :-
    N > 0,
    N1 is N - 1,
    fact(N1, F1),
    F is N * F1.

% A tail-recursive loop carries the running product.
product(0, Acc, Acc).
product(N, Acc, Result) :-
    N > 0,
    Next is N - 1,
    Updated is N * Acc,
    product(Next, Updated, Result).

main :-
    fact(5, F),
    product(5, 1, Iter),
    format("factorial(5)=~w iterative(5)=~w~n", [F, Iter]).`,
        expect: 'factorial(5)=120 iterative(5)=120',
        note: '`fact/2` multiplies as calls return. `product/3` passes the running product to the next call. Both start from a known nonnegative integer and give 1 for zero.'
      },
      datalog: {
        file: 'factorial.dl', effort: 3,
        run: 'souffle factorial.dl',
        code: `.decl fact(n:number, value:number)
fact(0, 1).
fact(n + 1, (n + 1) * value) :- fact(n, value), n < 5.

// Model a loop by recording the counter and accumulator at each step.
.decl step(remaining:number, acc:number)
step(5, 1).
step(k - 1, acc * k) :- step(k, acc), k > 0.

.decl result(line:symbol)
result(cat("factorial(5)=", to_string(f), " iterative(5)=", to_string(a))) :-
    fact(5, f), step(0, a).
.output result`,
        expect: 'result.csv\nfactorial(5)=120 iterative(5)=120',
        note: 'Follow `fact` upward from the base case and `step` downward from five. The second relation records the states of a loop. Both rules have a stopping condition because Soufflé allows arithmetic on new values.'
      }
    }
  },

  {
    id: 'collections',
    group: 'Data & Algorithms',
    title: 'Collections: sum, filter, maximum',
    prompt: 'Given the numbers 1, 2, 3, 4, 5 find their total, the subset that is even, and the largest value. Print exactly: sum=15 evens=[2,4] max=5',
    why: 'Containers are where the difference between a library and a language becomes visible. Some languages ship lists and maps as syntax; others expect you to build them or import them; two of the sixteen have no container in the language at all and expect you to model the data relationally.',
    takeaway: 'The empty list has sum 0 and no maximum. Console examples print `max=none` and Soufflé leaves the largest relation empty. With repeated values, positions help SQL and Datalog keep each occurrence distinct.',
    snippets: {
      asm: {
        file: 'collections.s', effort: 5,
        run: 'clang -arch arm64 collections.s -o collections && ./collections',
        code: `.text
    .globl _main
_main:
    stp  x29, x30, [sp, #-16]!
    mov  x29, sp
    stp  x19, x20, [sp, #-16]!
    stp  x21, x22, [sp, #-16]!
    sub  sp, sp, #16
    adrp x19, nums@PAGE
    add  x19, x19, nums@PAGEOFF
    adrp x20, numsEnd@PAGE
    add  x20, x20, numsEnd@PAGEOFF
    mov  x8, x19
    mov  x9, #0
    cmp  x8, x20
    b.eq Lempty
    ldrsw x21, [x8]              // first value, even for negative data
Lscan:
    ldrsw x10, [x8], #4
    add  x9, x9, x10
    cmp  x10, x21
    csel x21, x10, x21, gt
    cmp  x8, x20
    b.lo Lscan

    str  x9, [sp]
    adrp x0, header@PAGE
    add  x0, x0, header@PAGEOFF
    bl   _printf
    mov  w22, #0
Lfilter:
    cmp  x19, x20
    b.hs Lfinish
    ldrsw x8, [x19], #4
    tbnz w8, #0, Lfilter         // an odd value has bit zero set
    str  x8, [sp]
    adrp x0, item@PAGE
    add  x0, x0, item@PAGEOFF
    cbnz w22, Lemit
    add  x0, x0, #1              // skip the first comma
Lemit:
    bl   _printf
    mov  w22, #1
    b    Lfilter
Lfinish:
    str  x21, [sp]
    adrp x0, footer@PAGE
    add  x0, x0, footer@PAGEOFF
    bl   _printf
    b    Ldone
Lempty:
    adrp x0, empty@PAGE
    add  x0, x0, empty@PAGEOFF
    bl   _puts
Ldone:
    mov  w0, #0
    add  sp, sp, #16
    ldp  x21, x22, [sp], #16
    ldp  x19, x20, [sp], #16
    ldp  x29, x30, [sp], #16
    ret

    .data
    .p2align 2
nums:    .long 1, 2, 3, 4, 5
numsEnd:
header:  .asciz "sum=%ld evens=["
item:    .asciz ",%ld"
footer:  .asciz "] max=%ld\\n"
empty:   .asciz "sum=0 evens=[] max=none"`,
        expect: 'sum=15 evens=[2,4] max=5',
        note: 'The first pass adds every value and keeps the largest seen so far. The second prints even values as it finds them. Testing bit zero works for negative integers too, and the output needs no fixed buffer.'
      },
      c: {
        file: 'collections.c', effort: 3, 
        run: 'clang collections.c -o collections && ./collections',
        code: `#include <stdio.h>

int main(void) {
    int nums[] = {1, 2, 3, 4, 5};
    int n = sizeof nums / sizeof nums[0];
    if (!n) {
        puts("sum=0 evens=[] max=none");
        return 0;
    }
    int evens[n], even_count = 0;
    int sum = 0, max = nums[0];

    for (int i = 0; i < n; i++) {
        sum += nums[i];
        if (nums[i] > max) max = nums[i];
        if (nums[i] % 2 == 0) evens[even_count++] = nums[i];
    }

    printf("sum=%d evens=[", sum);
    for (int i = 0; i < even_count; i++)
        printf("%s%d", i ? "," : "", evens[i]);
    printf("] max=%d\\n", max);
    return 0;
}`,
        expect: 'sum=15 evens=[2,4] max=5',
        note: 'Three loops collapsed into one pass, and the caller owns the output buffer and its capacity. The formatting loop is written by hand because there is no join.'
      },
      cpp: {
        file: 'collections.cpp', effort: 2, 
        run: 'clang++ -std=c++20 collections.cpp -o collections && ./collections',
        code: `#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

int main() {
    std::vector<int> nums = {1, 2, 3, 4, 5};

    int sum = std::accumulate(nums.begin(), nums.end(), 0);
    if (nums.empty()) {
        std::cout << "sum=0 evens=[] max=none" << std::endl;
        return 0;
    }
    int max = *std::max_element(nums.begin(), nums.end());

    std::vector<int> evens;
    std::copy_if(nums.begin(), nums.end(), std::back_inserter(evens),
                 [](int n) { return n % 2 == 0; });

    std::cout << "sum=" << sum << " evens=[";
    for (std::size_t i = 0; i < evens.size(); ++i)
        std::cout << (i ? "," : "") << evens[i];
    std::cout << "] max=" << max << std::endl;
}`,
        expect: 'sum=15 evens=[2,4] max=5',
        note: 'The algorithms moved into <numeric> and <algorithm>: accumulate, max_element, copy_if. The container is a library type that knows its own size, and the loop still appears only where output is formatted.'
      },
      rust: {
        file: 'collections.rs', effort: 2, 
        run: 'rustc collections.rs -o collections && ./collections',
        code: `fn main() {
    let nums: Vec<i32> = vec![1, 2, 3, 4, 5];

    let sum: i32 = nums.iter().sum();
    let max = nums.iter().max().map_or("none".to_string(), |n| n.to_string());
    let evens: Vec<i32> = nums.iter().copied().filter(|n| n % 2 == 0).collect();

    let evens_text = evens.iter().map(|n| n.to_string()).collect::<Vec<_>>().join(",");
    println!("sum={} evens=[{}] max={}", sum, evens_text, max);
}`,
        expect: 'sum=15 evens=[2,4] max=5',
        note: 'The iterator returns an option from `max`. With no elements, `map_or` gives the text `none`. A negative maximum is still a value.'
      },
      blood: {
        file: 'collections.blood', effort: 2,
        run: 'blood run --offline collections.blood',
        code: `namespace collections

pub fn main()
    needs { std.sys.Stdio }
    fails { std.sys.IoError } {
    let nums: Vec<i64> = [1, 2, 3, 4, 5]
    let total: i64 = 0
    if nums.len() == 0 {
        std.sys.Stdio.write_out("sum=0 evens=[] max=none\\n")?
        return
    }
    let largest = nums[0]
    let evens = Vec.new<str>()
    for n in nums {
        total = total + n
        if n % 2 == 0 { evens.push("$n") }
        if n > largest { largest = n }
    }
    let values = std.text.join(evens, ",")
    let line = "sum=$total evens=[$values] max=$largest\\n"
    std.sys.Stdio.write_out(line)?
}`,
        expect: 'sum=15 evens=[2,4] max=5',
        note: 'Check the length before reading `nums[0]`. Starting with the first element gives the right maximum even if every number is negative. The signed type `i64` can represent those inputs.'
      },
      go: {
        file: 'collections.go', effort: 2, 
        run: 'go run collections.go',
        code: `package main

import (
	"fmt"
	"strconv"
	"strings"
)

func main() {
	nums := []int{1, 2, 3, 4, 5}

	if len(nums) == 0 {
		fmt.Println("sum=0 evens=[] max=none")
		return
	}
	sum, max := 0, nums[0]
	var evens []int
	for _, n := range nums {
		sum += n
		if n > max {
			max = n
		}
		if n%2 == 0 {
			evens = append(evens, n)
		}
	}

	parts := make([]string, 0, len(evens))
	for _, n := range evens {
		parts = append(parts, strconv.Itoa(n))
	}
	fmt.Printf("sum=%d evens=[%s] max=%d\\n", sum, strings.Join(parts, ","), max)
}`,
        expect: 'sum=15 evens=[2,4] max=5',
        note: 'One loop, as in C, with `append` handling growth and `range` giving both index and value. Strings need explicit conversion — Go has one numeric type per width and no implicit casting.'
      },
      java: {
        file: 'Collections.java', effort: 3, 
        run: 'java Collections.java',
        code: `import java.util.*;
import java.util.stream.*;

public class Collections {
    public static void main(String[] args) {
        List<Integer> nums = List.of(1, 2, 3, 4, 5);

        int sum = nums.stream().mapToInt(Integer::intValue).sum();
        String max = nums.stream().max(Integer::compareTo)
            .map(String::valueOf).orElse("none");
        String evens = nums.stream()
                .filter(n -> n % 2 == 0)
                .map(String::valueOf)
                .collect(Collectors.joining(","));

        System.out.printf("sum=%d evens=[%s] max=%s%n", sum, evens, max);
    }
}`,
        expect: 'sum=15 evens=[2,4] max=5',
        note: '`max` returns an optional value. `map` converts a present number to text and `orElse` supplies `none` for an empty stream.'
      },
      csharp: {
        file: 'Program.cs', effort: 1, 
        run: 'dotnet run Program.cs',
        code: `var nums = new List<int> { 1, 2, 3, 4, 5 };

var max = nums.Count == 0 ? "none" : nums.Max().ToString();
Console.WriteLine($"sum={nums.Sum()} evens=[{string.Join(",", nums.Where(n => n % 2 == 0))}] max={max}");`,
        expect: 'sum=15 evens=[2,4] max=5',
        note: 'LINQ expresses filtering and aggregation with standard-library operations. Each enumeration has a cost; concise syntax does not itself establish the number of passes or runtime speed.'
      },
      python: {
        file: 'collections.py', effort: 1, 
        run: 'python3 collections.py',
        code: `nums = [1, 2, 3, 4, 5]

evens = [n for n in nums if n % 2 == 0]      # list comprehension
print(f"sum={sum(nums)} evens=[{','.join(map(str, evens))}] max={max(nums, default='none')}")`,
        expect: 'sum=15 evens=[2,4] max=5',
        note: 'The comprehension is the language\'s signature construction: one expression that builds a list, replacing the loop and the append. sum and max are ordinary built-in functions over any iterable.'
      },
      js: {
        file: 'collections.js', effort: 1, 
        run: 'node collections.js',
        code: `const nums = [1, 2, 3, 4, 5];

const sum = nums.reduce((a, b) => a + b, 0);
const max = nums.length ? Math.max(...nums) : 'none';
const evens = nums.filter(n => n % 2 === 0);

console.log('sum=%d evens=[%s] max=%s', sum, evens.join(','), max);`,
        expect: 'sum=15 evens=[2,4] max=5',
        note: 'Arrays carry higher-order methods as properties, so the operations are available without an import. `Math.max(...nums)` spreads the array into arguments — a neat trick that breaks on very large arrays.'
      },
      bash: {
        file: 'collections.sh', effort: 3, 
        run: 'bash collections.sh',
        code: `#!/usr/bin/env bash
nums=(1 2 3 4 5)
sum=0
max=\${nums[0]:-none}
evens=()
for n in "\${nums[@]}"; do
  sum=$(( sum + n ))
  (( n > max )) && max=$n
  (( n % 2 == 0 )) && evens+=("$n")
done
printf 'sum=%s evens=[%s] max=%s\\n' "$sum" "$(IFS=,; echo "\${evens[*]}")" "$max"`,
        expect: 'sum=15 evens=[2,4] max=5',
        note: 'Arrays exist but they are string collections with integer indices; the arithmetic happens inside $(( )). Building the joined string needs the IFS trick, because there is no join function.'
      },
      sql: {
        file: 'collections.sql', effort: 2, 
        run: `sqlite3 :memory: < collections.sql`,
        code: `WITH nums(pos, n) AS (VALUES (1,1), (2,2), (3,3), (4,4), (5,5)),
     evens AS (SELECT n FROM nums WHERE n % 2 = 0 ORDER BY pos)
SELECT 'sum=' || coalesce(sum(n), 0)
    || ' evens=[' || coalesce((SELECT group_concat(n, ',') FROM evens), '')
    || '] max=' || coalesce(max(n), 'none')
FROM nums;`,
        expect: 'sum=15 evens=[2,4] max=5',
        note: 'SUM, MAX and WHERE are built into the language, so the "algorithm" is implicit. Note that group_concat needs an explicit ORDER BY to be predictable — sets have no inherent order.'
      },
      haskell: {
        file: 'collections.hs', effort: 1, 
        run: 'runghc collections.hs',
        code: `nums :: [Int]
nums = [1, 2, 3, 4, 5]

main :: IO ()
main = putStrLn $ "sum=" ++ show (sum nums)
                ++ " evens=[" ++ intercalate "," (map show (filter even nums))
                ++ "] max=" ++ (if null nums then "none" else show (maximum nums))

intercalate :: String -> [String] -> String
intercalate sep = foldr (\\a b -> if null b then a else a ++ sep ++ b) ""`,
        expect: 'sum=15 evens=[2,4] max=5',
        note: 'sum, maximum and filter are ordinary functions over lists — nothing is special-cased, and `even` is itself a function. The join has to be written out (or imported from Data.List).'
      },
      ocaml: {
        file: 'collections.ml', effort: 2, 
        run: 'ocaml collections.ml',
        code: `let nums = [1; 2; 3; 4; 5]

let sum = List.fold_left ( + ) 0 nums
let largest = match nums with
  | [] -> "none"
  | first :: rest -> string_of_int (List.fold_left max first rest)
let evens = List.filter (fun n -> n mod 2 = 0) nums

let () =
  Printf.printf "sum=%d evens=[%s] max=%s\\n"
    sum
    (String.concat "," (List.map string_of_int evens))
    largest`,
        expect: 'sum=15 evens=[2,4] max=5',
        note: '`List.fold_left` and `List.filter` are the equivalents, and `( + )` is a function like any other — that is what makes it legal to pass the operator into the fold.'
      },
      prolog: {
        file: 'collections.pl', effort: 3, 
        run: 'swipl -q -g main -t halt collections.pl',
        code: `:- use_module(library(aggregate)).

nums([1, 2, 3, 4, 5]).

main :-
    nums(Ns),
    aggregate_all(sum(N), member(N, Ns), Sum),
    ( Ns = [] -> Max = none ; aggregate_all(max(N), member(N, Ns), Max) ),
    findall(N, (member(N, Ns), 0 is N mod 2), Evens),
    atomic_list_concat(Evens, ',', EvenText),
    format("sum=~w evens=[~w] max=~w~n", [Sum, EvenText, Max]).`,
        expect: 'sum=15 evens=[2,4] max=5',
        note: 'Aggregation is a library over the search space rather than a language feature: `aggregate_all(sum(N), member(N, Ns), Sum)` says "sum N over every solution of member(N, Ns)". The loop is the backtracking itself.'
      },
      datalog: {
        file: 'collections.dl', effort: 4,
        expect: 'total.csv\n15\n\nlargest.csv\n5\n\neven.csv\n2\t2\n4\t4',
        run: 'souffle collections.dl',
        code: `.decl item(pos:number, n:number)
item(1, 1). item(2, 2). item(3, 3). item(4, 4). item(5, 5).

// Positions distinguish repeated values and preserve the input order.
.decl total(s:number)
.decl largest(m:number)
.decl even(pos:number, n:number)
total(s) :- s = sum n : { item(_, n) }.
largest(m) :- m = max n : { item(_, n) }.
even(i, n) :- item(i, n), n % 2 = 0.
.output total, largest, even`,
        note: 'In `even.csv` each row pairs the original position with the value. Two equal numbers at different positions survive as distinct facts. For empty input `largest.csv` has no rows.'
      }
    }
  },

  {
    id: 'sorting',
    group: 'Data & Algorithms',
    title: 'Sorting (insertion sort)',
    prompt: 'Sort the numbers 5, 3, 8, 1, 9, 2 into ascending order using insertion sort — take each element and insert it into the already-sorted part. Print: sorted=[1,2,3,5,8,9]',
    why: 'Trace the fourth number, 1, as it enters the sorted prefix [3,5,8]. Which values must move? The examples show how to express this step with arrays, lists or rows.',
    takeaway: 'Insertion sort grows a sorted prefix one item at a time. Imperative versions move elements in an array. Haskell and OCaml insert into a list. SQLite and Soufflé record each step with positions, so two equal numbers can occupy different slots.',
    snippets: {
      asm: {
        file: 'sorting.s', effort: 5, expect: 'sorted=[1,2,3,5,8,9]',
        run: 'clang -arch arm64 sorting.s -o sorting && ./sorting',
        code: `.section __TEXT,__text
    .globl _main
_main:
    stp   x29, x30, [sp, #-16]!
    mov   x29, sp
    stp   x19, x20, [sp, #-16]!
    stp   x21, x22, [sp, #-16]!
    stp   x23, x24, [sp, #-16]!
    stp   x25, x26, [sp, #-16]!
    sub   sp, sp, #16                // one printf argument, with stack alignment
    adrp  x19, data@PAGE
    add   x19, x19, data@PAGEOFF

    adrp  x25, dataEnd@PAGE
    add   x25, x25, dataEnd@PAGEOFF
    sub   x25, x25, x19
    lsr   x25, x25, #2            // number of 4-byte integers
    mov   w20, #1                    // i = 1
outer:
    cmp   w20, w25
    b.ge  print
    ldr   w21, [x19, w20, SXTW #2]   // key = a[i]
    sub   w22, w20, #1               // j = i - 1
inner:
    cmp   w22, #0
    b.lt  place
    ldr   w23, [x19, w22, SXTW #2]   // a[j]
    cmp   w23, w21
    b.le  place
    add   w24, w22, #1
    str   w23, [x19, w24, SXTW #2]   // shift a[j] right
    sub   w22, w22, #1
    b     inner
place:
    add   w24, w22, #1
    str   w21, [x19, w24, SXTW #2]   // drop key into the hole
    add   w20, w20, #1
    b     outer

print:
    adrp  x0, header@PAGE
    add   x0, x0, header@PAGEOFF
    bl    _printf
    mov   w20, #0
nextItem:
    cmp   w20, w25
    b.ge  done
    ldrsw x8, [x19, w20, SXTW #2]
    str   x8, [sp]
    adrp  x0, item@PAGE
    add   x0, x0, item@PAGEOFF
    cbnz  w20, emitItem
    add   x0, x0, #1             // no comma before the first item
emitItem:
    bl    _printf
    add   w20, w20, #1
    b     nextItem
done:
    adrp  x0, endList@PAGE
    add   x0, x0, endList@PAGEOFF
    bl    _puts
    add   sp, sp, #16
    ldp   x25, x26, [sp], #16
    ldp   x23, x24, [sp], #16
    ldp   x21, x22, [sp], #16
    ldp   x19, x20, [sp], #16
    ldp   x29, x30, [sp], #16
    mov   w0, #0
    ret

    .data
    .p2align 2
data: .long 5, 3, 8, 1, 9, 2
dataEnd:
header:  .asciz "sorted=["
item:    .asciz ",%d"
endList: .asciz "]"`,
        note: 'Subtract the address of `data` from `dataEnd` to get the length in bytes. Shifting right by two divides by four, the size of each integer. An empty input skips the insertion steps.'
      },
      c: {
        file: 'sorting.c', effort: 2, 
        run: 'clang sorting.c -o sorting && ./sorting',
        code: `#include <stdio.h>

int main(void) {
    int a[] = {5, 3, 8, 1, 9, 2};
    int n = sizeof a / sizeof a[0];

    for (int i = 1; i < n; i++) {
        int key = a[i], j = i - 1;
        while (j >= 0 && a[j] > key) {
            a[j + 1] = a[j];
            j--;
        }
        a[j + 1] = key;
    }

    printf("sorted=[");
    for (int i = 0; i < n; i++) printf("%s%d", i ? "," : "", a[i]);
    printf("]\\n");
    return 0;
}`,
        expect: 'sorted=[1,2,3,5,8,9]',
        note: 'The classic nested shift, in place, with `sizeof a / sizeof a[0]` as the way to recover an array length — the container does not carry it.'
      },
      cpp: {
        file: 'sorting.cpp', effort: 2, 
        run: 'clang++ -std=c++20 sorting.cpp -o sorting && ./sorting',
        code: `#include <algorithm>
#include <iostream>
#include <vector>

int main() {
    std::vector<int> a = {5, 3, 8, 1, 9, 2};

    for (std::size_t i = 1; i < a.size(); ++i) {     // the algorithm, by hand
        int key = a[i];
        std::size_t j = i;
        while (j > 0 && a[j - 1] > key) { a[j] = a[j - 1]; --j; }
        a[j] = key;
    }

    std::cout << "sorted=[";
    for (std::size_t i = 0; i < a.size(); ++i) std::cout << (i ? "," : "") << a[i];
    std::cout << "]" << std::endl;

    // What you would actually write in production:
    // std::sort(a.begin(), a.end());
}`,
        expect: 'sorted=[1,2,3,5,8,9]',
        note: 'Insertion sort is written out to match the task. std::sort is a separate library option with specified complexity requirements; implementations commonly use introsort, but that exact algorithm is not mandated.'
      },
      rust: {
        file: 'sorting.rs', effort: 2, 
        run: 'rustc sorting.rs -o sorting && ./sorting',
        code: `fn insertion_sort(a: &mut Vec<i32>) {
    for i in 1..a.len() {
        let key = a[i];
        let mut j = i;
        while j > 0 && a[j - 1] > key {
            a[j] = a[j - 1];
            j -= 1;
        }
        a[j] = key;
    }
}

fn main() {
    let mut a = vec![5, 3, 8, 1, 9, 2];
    insertion_sort(&mut a);
    let text: Vec<String> = a.iter().map(|n| n.to_string()).collect();
    println!("sorted=[{}]", text.join(","));
    // Sorting a copy would be: let mut b = a.clone(); b.sort();
}`,
        expect: 'sorted=[1,2,3,5,8,9]',
        note: 'The mutable borrow `&mut Vec<i32>` is the whole story: the function is allowed to change the caller\'s data, and the compiler proves nothing else is reading it at the same time. Index bounds are checked at runtime.'
      },
      blood: {
        file: 'sorting.blood', effort: 2,
        run: 'blood run --offline sorting.blood',
        code: `namespace sorting

fn insertion_sort(mut nums: Vec<i64>) {
    for i in 1..nums.len() {
        let key = nums[i]
        let j = i
        while j > 0 && nums[j - 1] > key {
            nums[j] = nums[j - 1]
            j = j - 1
        }
        nums[j] = key
    }
}

pub fn main()
    needs { std.sys.Stdio }
    fails { std.sys.IoError } {
    let nums: Vec<i64> = [5, 3, 8, 1, 9, 2]
    insertion_sort(mut nums)
    let values = std.text.join(nums.map { n => "$n" }, ",")
    std.sys.Stdio.write_out("sorted=[$values]\\n")?
}`,
        expect: 'sorted=[1,2,3,5,8,9]',
        note: 'Before each step, the first `i` values are sorted. Shift larger values right, then fill the gap. Both the parameter and the call say `mut` because the caller’s vector changes.'
      },
      go: {
        file: 'sorting.go', effort: 2, 
        run: 'go run sorting.go',
        code: `package main

import (
	"fmt"
	"strconv"
	"strings"
)

func insertionSort(a []int) {
	for i := 1; i < len(a); i++ {
		key, j := a[i], i
		for j > 0 && a[j-1] > key {
			a[j] = a[j-1]
			j--
		}
		a[j] = key
	}
}

func main() {
	a := []int{5, 3, 8, 1, 9, 2}
	insertionSort(a)                 // slices are references: this mutates a
	parts := make([]string, len(a))
	for i, n := range a {
		parts[i] = strconv.Itoa(n)
	}
	fmt.Printf("sorted=[%s]\\n", strings.Join(parts, ","))
}`,
        expect: 'sorted=[1,2,3,5,8,9]',
        note: 'A slice is a pointer, a length and a capacity, so passing `a` to the function passes a reference to the same backing array — no `&` needed, and no copy made.'
      },
      java: {
        file: 'Sorting.java', effort: 3, 
        run: 'java Sorting.java',
        code: `import java.util.*;

public class Sorting {
    static void insertionSort(int[] a) {
        for (int i = 1; i < a.length; i++) {
            int key = a[i], j = i;
            while (j > 0 && a[j - 1] > key) { a[j] = a[j - 1]; j--; }
            a[j] = key;
        }
    }

    public static void main(String[] args) {
        int[] a = {5, 3, 8, 1, 9, 2};
        insertionSort(a);
        StringJoiner text = new StringJoiner(",");
        for (int n : a) text.add(String.valueOf(n));
        System.out.println("sorted=[" + text + "]");
        // java.util.Arrays.sort(a) is the one-liner;
        // Arrays.stream(a).sorted().boxed().toList() the functional one.
    }
}`,
        expect: 'sorted=[1,2,3,5,8,9]',
        note: 'Java passes an array reference by value. The copied reference still points to the same array, so element mutation is visible to the caller; assigning the parameter to another array would not replace the caller’s variable.'
      },
      csharp: {
        file: 'Program.cs', effort: 2, 
        run: 'dotnet run Program.cs',
        code: `int[] a = { 5, 3, 8, 1, 9, 2 };

for (int i = 1; i < a.Length; i++) {          // the algorithm, by hand
    int key = a[i], j = i;
    while (j > 0 && a[j - 1] > key) { a[j] = a[j - 1]; j--; }
    a[j] = key;
}

Console.WriteLine($"sorted=[{string.Join(",", a)}]");
// What you would actually write: Array.Sort(a); or a.OrderBy(n => n).ToArray();`,
        expect: 'sorted=[1,2,3,5,8,9]',
        note: 'Int32[] is a real array of values — no boxing, no per-element object — and string.Join renders it in one call.'
      },
      python: {
        file: 'sorting.py', effort: 2, 
        run: 'python3 sorting.py',
        code: `def insertion_sort(a):
    for i in range(1, len(a)):
        key, j = a[i], i
        while j > 0 and a[j - 1] > key:
            a[j] = a[j - 1]
            j -= 1
        a[j] = key
    return a

nums = [5, 3, 8, 1, 9, 2]
insertion_sort(nums)
print(f"sorted=[{','.join(map(str, nums))}]")
# The one-liner would be: sorted(nums)`,
        expect: 'sorted=[1,2,3,5,8,9]',
        note: 'Note the deliberate omission of return: the list was mutated in place, which is the Python idiom for lists but would be a bug for tuples or strings — those are immutable and `sorted()` returns a new object instead.'
      },
      js: {
        file: 'sorting.js', effort: 2, 
        run: 'node sorting.js',
        code: `function insertionSort(a) {
  for (let i = 1; i < a.length; i++) {
    const key = a[i];
    let j = i;
    while (j > 0 && a[j - 1] > key) { a[j] = a[j - 1]; j--; }
    a[j] = key;
  }
  return a;
}

const nums = [5, 3, 8, 1, 9, 2];
console.log('sorted=[%s]', insertionSort(nums).join(','));
// The built-in is nums.sort((x, y) => x - y): without the comparator it sorts
// as strings, so [10, 9] would come out as [10, 9] "alphabetically".`,
        expect: 'sorted=[1,2,3,5,8,9]',
        note: 'The explicit loop compares numbers. Array.prototype.sort instead compares string representations by default; use a numeric comparator such as (a, b) => a - b for a numeric sort.'
      },
      bash: {
        file: 'sorting.sh', effort: 4, 
        run: 'bash sorting.sh',
        code: `#!/usr/bin/env bash
a=(5 3 8 1 9 2)
n=\${#a[@]}

for (( i = 1; i < n; i++ )); do
  key=\${a[i]}
  j=$(( i - 1 ))
  while (( j >= 0 && a[j] > key )); do
    a[j + 1]=\${a[j]}
    j=$(( j - 1 ))
  done
  a[j + 1]=$key
done

printf 'sorted=[%s]\\n' "$(IFS=,; echo "\${a[*]}")"

# What you would actually write:  printf '%s\\n' 5 3 8 1 9 2 | sort -n | paste -sd,`,
        expect: 'sorted=[1,2,3,5,8,9]',
        note: 'C-style `for (( ))` loops exist in bash, so the algorithm survives translation — but every element is still a string being compared numerically by an integer coercion, and the sort tool one line below is what a real script would use.'
      },
      sql: {
        file: 'sorting.sql', effort: 4,
        run: 'sqlite3 :memory: < sorting.sql',
        code: `WITH RECURSIVE
  input(i, n) AS (VALUES (1,5), (2,3), (3,8), (4,1), (5,9), (6,2)),
  -- Place a new value after all earlier values <= it.
  slots(i, n, pos) AS (
    SELECT i, n, 1 + (SELECT count(*) FROM input AS old
                       WHERE old.i < x.i AND old.n <= x.n)
    FROM input AS x
  ),
  step(i, pos, n) AS (
    SELECT i, pos, n FROM slots
    UNION ALL
    -- Carry each previous value forward, shifting the suffix right.
    SELECT s.i, p.pos + (p.pos >= s.pos), p.n
    FROM step AS p JOIN slots AS s ON s.i = p.i + 1
  ),
  final AS (
    SELECT n FROM step WHERE i = (SELECT max(i) FROM input) ORDER BY pos
  )
SELECT 'sorted=[' || coalesce(group_concat(n, ','), '') || ']' FROM final;`,
        expect: 'sorted=[1,2,3,5,8,9]',
        note: 'For each new value, count earlier values no larger than it to find its insertion position. Each step shifts the suffix one place to the right. The last `ORDER BY` reads the computed positions, so it never compares the original values.'
      },
      haskell: {
        file: 'sorting.hs', effort: 2, 
        run: 'runghc sorting.hs',
        code: `insert :: Int -> [Int] -> [Int]
insert x [] = [x]
insert x (y : ys)
  | x <= y    = x : y : ys
  | otherwise = y : insert x ys

insertionSort :: [Int] -> [Int]
insertionSort = foldr insert []        -- insert each element into a sorted list

main :: IO ()
main = putStrLn $ "sorted=[" ++ join "," (map show (insertionSort [5, 3, 8, 1, 9, 2])) ++ "]"
  where join sep = foldr (\\a b -> if null b then a else a ++ sep ++ b) ""`,
        expect: 'sorted=[1,2,3,5,8,9]',
        note: 'The inner loop became `insert`, written with pattern matching, and the outer loop became `foldr`. No indices, no mutation, no swap — the same algorithm in a different coordinate system.'
      },
      ocaml: {
        file: 'sorting.ml', effort: 2, 
        run: 'ocaml sorting.ml',
        code: `let rec insert x = function
  | [] -> [x]
  | y :: ys when x <= y -> x :: y :: ys
  | y :: ys -> y :: insert x ys

let insertion_sort xs = List.fold_right insert xs []

let () =
  let sorted = insertion_sort [5; 3; 8; 1; 9; 2] in
  Printf.printf "sorted=[%s]\\n" (String.concat "," (List.map string_of_int sorted))`,
        expect: 'sorted=[1,2,3,5,8,9]',
        note: 'Trace `List.fold_right insert xs []` from the right. The empty list holds the initial result. Each step inserts one value into an already sorted list.'
      },
      prolog: {
        file: 'sorting.pl', effort: 3, 
        run: 'swipl -q -g main -t halt sorting.pl',
        code: `insert(X, [], [X]).
insert(X, [Y | Ys], [X, Y | Ys]) :- X =< Y, !.
insert(X, [Y | Ys], [Y | Zs])    :- insert(X, Ys, Zs).

insertion_sort([], []).
insertion_sort([X | Xs], Sorted) :-
    insertion_sort(Xs, Rest),
    insert(X, Rest, Sorted).

main :-
    insertion_sort([5, 3, 8, 1, 9, 2], Sorted),
    atomic_list_concat(Sorted, ',', Text),
    format("sorted=[~w]~n", [Text]).`,
        expect: 'sorted=[1,2,3,5,8,9]',
        note: 'The final argument carries the resulting list. Arithmetic comparisons require known numeric operands, so this insertion-sort definition is intended for a known input list; arbitrary reverse queries are not guaranteed to work.'
      },
      datalog: {
        file: 'sorting.dl', effort: 4,
        run: 'souffle sorting.dl',
        code: `// Keep the insertion order, including repeated values.
.decl item(i:number, n:number)
item(1, 5). item(2, 3). item(3, 8). item(4, 1). item(5, 9). item(6, 2).

// Insert just after all earlier values less than or equal to n.
.decl slot(i:number, pos:number)
slot(i, p) :- item(i, n), p = 1 + count : { item(j, m), j < i, m <= n }.

// At each step insert one value and shift the old suffix right.
.decl step(i:number, pos:number, n:number)
step(i, p, n)     :- item(i, n), slot(i, p).
step(i, p, n)     :- step(j, p, n), i = j + 1, slot(i, k), p < k.
step(i, p + 1, n) :- step(j, p, n), i = j + 1, slot(i, k), p >= k.

.decl rank(n:number, pos:number)
rank(n, p) :- last = max i : { item(i, _) }, step(last, p, n).
.output rank`,
        expect: 'rank.csv\n1\t1\n2\t2\n3\t3\n5\t4\n8\t5\n9\t6',
        note: 'The first column of `step` identifies the insertion step. Each new item gets a slot and later positions shift right. Open `rank.csv` and read the second column for the final position of each value. Keeping the position preserves duplicates even when file rows arrive out of order.'
      }
    }
  },

  {
    id: 'wordcount',
    group: 'Data & Algorithms',
    title: 'Text processing (word frequency)',
    prompt: 'Take the sentence "the cat sat on the mat the cat", count how often each word appears, and print the two most frequent words as word=count, most frequent first: the=3 then cat=2',
    why: 'Text is where programming languages meet the real world of messy input and formatted output. This task needs iteration, a lookup structure, comparison and formatting — so it exposes the difference between languages that make strings first-class and those that treat them as byte arrays.',
    takeaway: 'Count words separated by one or more spaces. Print up to two distinct words, highest count first. Break ties alphabetically for these lowercase English words. An empty sentence yields no rows. In Datalog, positions keep repeated occurrences distinct.',
    snippets: {
      asm: {
        file: 'wordcount.s', effort: 5,
        run: 'clang -arch arm64 wordcount.s -o wordcount && ./wordcount',
        code: `.text
    .globl _main
_main:
    stp  x29, x30, [sp, #-16]!
    mov  x29, sp
    stp  x19, x20, [sp, #-16]!
    stp  x21, x22, [sp, #-16]!
    sub  sp, sp, #16
    adrp x21, sentence@PAGE
    add  x21, x21, sentence@PAGEOFF
    mov  x0, x21
    bl   _strlen
    add  x0, x0, #1              // upper bound on distinct words
    mov  x1, #16                 // row = word pointer and count
    bl   _calloc
    cbz  x0, Lfail
    mov  x19, x0                 // table
    mov  x20, #0                 // number of rows
    mov  x0, x21                 // strtok modifies the writable string
Ltoken:
    adrp x1, spaces@PAGE
    add  x1, x1, spaces@PAGEOFF
    bl   _strtok
    cbz  x0, Lrank
    mov  x21, x0
    mov  x22, #0
Lfind:
    cmp  x22, x20
    b.eq Lnew
    add  x8, x19, x22, lsl #4
    ldr  x0, [x8]
    mov  x1, x21
    bl   _strcmp
    cbz  w0, Lcount
    add  x22, x22, #1
    b    Lfind
Lnew:
    add  x8, x19, x22, lsl #4
    str  x21, [x8]
    add  x20, x20, #1
Lcount:
    add  x8, x19, x22, lsl #4
    ldr  x9, [x8, #8]
    add  x9, x9, #1
    str  x9, [x8, #8]
    mov  x0, #0                  // resume tokenization
    b    Ltoken
Lrank:
    mov  x0, x19
    mov  x1, x20
    mov  x2, #16
    adrp x3, byCount@PAGE
    add  x3, x3, byCount@PAGEOFF
    bl   _qsort
    mov  x22, #0
Lprint:
    cmp  x22, x20
    b.hs Lfree
    add  x8, x19, x22, lsl #4
    ldp  x9, x10, [x8]
    stp  x9, x10, [sp]
    adrp x0, fmt@PAGE
    add  x0, x0, fmt@PAGEOFF
    bl   _printf
    add  x22, x22, #1
    cmp  x22, #2
    b.lo Lprint
Lfree:
    mov  x0, x19
    bl   _free
    mov  w0, #0
    b    Ldone
Lfail:
    mov  w0, #1
Ldone:
    add  sp, sp, #16
    ldp  x21, x22, [sp], #16
    ldp  x19, x20, [sp], #16
    ldp  x29, x30, [sp], #16
    ret

// Descending count, then alphabetical order for ties.
byCount:
    ldr  x8, [x0, #8]
    ldr  x9, [x1, #8]
    cmp  x8, x9
    b.eq Ltie
    mov  w0, #1
    cneg w0, w0, hi
    ret
Ltie:
    ldr  x0, [x0]
    ldr  x1, [x1]
    b    _strcmp

    .data
sentence: .asciz "the cat sat on the mat the cat"
spaces:   .asciz " \\t\\n"
fmt:      .asciz "%s=%ld\\n"`,
        expect: 'the=3\ncat=2',
        note: '`strtok` splits a writable sentence into words. Each token updates a row or starts a new one. `qsort` puts the largest counts first and breaks ties alphabetically. The loop prints at most two rows.'
      },
      c: {
        file: 'wordcount.c', effort: 4, 
        run: 'clang wordcount.c -o wordcount && ./wordcount',
        code: `#include <stdio.h>
#include <string.h>

int main(void) {
    char text[] = "the cat sat on the mat the cat";
    char *words[sizeof text];
    int counts[sizeof text];
    int n = 0;

    for (char *w = strtok(text, " "); w != NULL; w = strtok(NULL, " ")) {
        int found = -1;
        for (int i = 0; i < n; i++)
            if (strcmp(words[i], w) == 0) { found = i; break; }
        if (found < 0) { words[n] = w; counts[n] = 1; n++; }
        else counts[found]++;
    }

    for (int rank = 0; rank < 2 && rank < n; rank++) {          /* top two, by hand */
        int best = -1;
        for (int i = 0; i < n; i++) {
            if (counts[i] < 0) continue;
            if (best < 0 || counts[i] > counts[best] ||
                (counts[i] == counts[best] && strcmp(words[i], words[best]) < 0))
                best = i;
        }
        printf("%s=%d\\n", words[best], counts[best]);
        counts[best] = -1;                          /* mark as used */
    }
    return 0;
}`,
        expect: 'the=3\ncat=2',
        note: '`strtok` splits the sentence in place. A linear search finds the count for each word. The selection loop compares counts first and spelling second.'
      },
      cpp: {
        file: 'wordcount.cpp', effort: 2, 
        run: 'clang++ -std=c++20 wordcount.cpp -o wordcount && ./wordcount',
        code: `#include <algorithm>
#include <iostream>
#include <map>
#include <sstream>
#include <vector>

int main() {
    std::string text = "the cat sat on the mat the cat";
    std::map<std::string, int> counts;
    std::istringstream stream(text);
    for (std::string word; stream >> word; )
        counts[word]++;                            // inserts 0 first if absent

    std::vector<std::pair<std::string, int>> pairs(counts.begin(), counts.end());
    std::sort(pairs.begin(), pairs.end(), [](const auto &a, const auto &b) {
        return a.second != b.second ? a.second > b.second : a.first < b.first;
    });

    for (std::size_t i = 0; i < 2 && i < pairs.size(); ++i)
        std::cout << pairs[i].first << "=" << pairs[i].second << "\\n";
}`,
        expect: 'the=3\ncat=2',
        note: 'The stream extraction operator does the splitting, map::operator[] does the insert-or-increment, and the comparator spells out the tie-break rule that other languages leave implicit.'
      },
      rust: {
        file: 'wordcount.rs', effort: 2, 
        run: 'rustc wordcount.rs -o wordcount && ./wordcount',
        code: `use std::collections::HashMap;

fn main() {
    let text = "the cat sat on the mat the cat";

    let mut counts: HashMap<&str, usize> = HashMap::new();
    for word in text.split_whitespace() {
        *counts.entry(word).or_insert(0) += 1;
    }

    let mut pairs: Vec<(&str, usize)> = counts.into_iter().collect();
    pairs.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(b.0)));   // count desc, word asc

    for (word, n) in pairs.iter().take(2) {
        println!("{}={}", word, n);
    }
}`,
        expect: 'the=3\ncat=2',
        note: 'HashMap iteration order is random, so the explicit sort is not cosmetic — without it this program prints a different order on different runs. `entry().or_insert()` is the insert-or-default idiom.'
      },
      blood: {
        file: 'wordcount.blood', effort: 2,
        run: 'blood run --offline wordcount.blood',
        code: `namespace wordcount

pub fn main()
    needs { std.sys.Stdio }
    fails { std.sys.IoError } {
    let sentence = "the cat sat on the mat the cat"
    let counts = Map.new<str, u64>()
    for word in sentence.split(" ") {
        if word == "" { continue }
        let count = counts.lookup(word) ?? 0
        counts.insert(word.clone(), count + 1)
    }
    let ranked = counts.entries()
    ranked.sort_by { a, b =>
        if a.1 == b.1 { a.0.cmp(b.0) } else { b.1.cmp(a.1) }
    }
    for i in 0..ranked.len() {
        if i == 2 { break }
        let (word, count) = ranked[i]
        std.sys.Stdio.write_out("$word=$count\\n")?
    }
}`,
        expect: 'the=3\ncat=2',
        note: 'Skip empty pieces between spaces. `??` starts each new count at zero. Compare the words when counts tie and stop after at most two entries.'
      },
      go: {
        file: 'wordcount.go', effort: 2, 
        run: 'go run wordcount.go',
        code: `package main

import (
	"fmt"
	"sort"
	"strings"
)

func main() {
	text := "the cat sat on the mat the cat"

	counts := make(map[string]int)
	for _, word := range strings.Fields(text) {
		counts[word]++
	}

	type pair struct {
		word  string
		count int
	}
	pairs := make([]pair, 0, len(counts))
	for w, c := range counts {
		pairs = append(pairs, pair{w, c})
	}
	sort.Slice(pairs, func(i, j int) bool {
		if pairs[i].count != pairs[j].count {
			return pairs[i].count > pairs[j].count
		}
		return pairs[i].word < pairs[j].word
	})

	for _, p := range pairs[:min(2, len(pairs))] {
		fmt.Printf("%s=%d\\n", p.word, p.count)
	}
}`,
        expect: 'the=3\ncat=2',
        note: 'strings.Fields splits on any whitespace run, and the local `pair` struct exists only to make sorting possible — Go has no built-in way to sort a map by value.'
      },
      java: {
        file: 'WordCount.java', effort: 3, 
        run: 'java WordCount.java',
        code: `import java.util.*;
import java.util.stream.*;

public class WordCount {
    public static void main(String[] args) {
        String text = "the cat sat on the mat the cat";

        Map<String, Long> counts = Arrays.stream(text.split(" "))
            .filter(w -> !w.isEmpty())
                .collect(Collectors.groupingBy(w -> w, Collectors.counting()));

        counts.entrySet().stream()
              .sorted(Comparator.comparingLong((Map.Entry<String, Long> e) -> e.getValue())
                                .reversed()
                                .thenComparing(Map.Entry::getKey))
              .limit(2)
              .forEach(e -> System.out.printf("%s=%d%n", e.getKey(), e.getValue()));
    }
}`,
        expect: 'the=3\ncat=2',
        note: 'Two passes over the data expressed as two stream pipelines: group and count, then sort and take. The comparator has to be annotated with its type because the generic inference cannot work it out from the lambda alone.'
      },
      csharp: {
        file: 'Program.cs', effort: 1, 
        run: 'dotnet run Program.cs',
        code: `var text = "the cat sat on the mat the cat";

var top = text.Split(' ', StringSplitOptions.RemoveEmptyEntries)
              .GroupBy(w => w)
              .Select(g => new { Word = g.Key, Count = g.Count() })
              .OrderByDescending(x => x.Count)
              .ThenBy(x => x.Word)
              .Take(2);

foreach (var item in top)
    Console.WriteLine($"{item.Word}={item.Count}");`,
        expect: 'the=3\ncat=2',
        note: 'The same four operations as the Java version, in the order they read in English: group, project, order, take. Anonymous types spare you a declared pair class.'
      },
      python: {
        file: 'wordcount.py', effort: 1, 
        run: 'python3 wordcount.py',
        code: `from collections import Counter

text = "the cat sat on the mat the cat"

counts = Counter(text.split())
for word, n in sorted(counts.items(), key=lambda pair: (-pair[1], pair[0]))[:2]:
    print(f"{word}={n}")`,
        expect: 'the=3\ncat=2',
        note: '`Counter` records each frequency. Sorting by negative count and then by word puts the most frequent word first and resolves ties alphabetically. Slicing works even with fewer than two words.'
      },
      js: {
        file: 'wordcount.js', effort: 1, 
        run: 'node wordcount.js',
        code: `const text = 'the cat sat on the mat the cat';

const counts = text.split(' ').filter(Boolean).reduce((acc, word) => {
  acc[word] = (acc[word] || 0) + 1;
  return acc;
}, Object.create(null));

Object.entries(counts)
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .slice(0, 2)
  .forEach(([word, n]) => console.log('%s=%d', word, n));`,
        expect: 'the=3\ncat=2',
        note: 'A plain object doubles as a hash map. Property order for string keys is insertion order, but sorting explicitly is still required here because the counts do not arrive in order.'
      },
      bash: {
        file: 'wordcount.sh', effort: 2, 
        run: 'bash wordcount.sh',
        code: `#!/usr/bin/env bash
export LC_ALL=C
printf '%s\\n' "the cat sat on the mat the cat" |
  tr ' ' '\\n' |        # one word per line
  awk 'NF' |           # discard empty fields
  sort |               # group identical words
  uniq -c |            # count each group
  sort -k1,1nr -k2,2 | # most frequent first, then alphabetical
  head -2 |            # the top two
  awk '{ print $2 "=" $1 }'   # printf "%s=%d"

# Each stage reads the stream from the previous one.`,
        expect: 'the=3\ncat=2',
        note: 'This is the whole idea of the shell: tr splits, sort groups, uniq counts, sort ranks, awk formats. Each stage is a separate process, and the "data structure" is the stream between them.'
      },
      sql: {
        file: 'wordcount.sql', effort: 3,
        run: 'sqlite3 :memory: < wordcount.sql',
        code: `WITH RECURSIVE words(w, rest) AS (
  VALUES ('', 'the cat sat on the mat the cat ')
  UNION ALL
  SELECT substr(rest, 1, instr(rest, ' ') - 1),
         substr(rest, instr(rest, ' ') + 1)
  FROM words WHERE rest <> ''
)
SELECT w || '=' || count(*)
FROM words WHERE w <> ''
GROUP BY w ORDER BY count(*) DESC, w LIMIT 2;`,
        expect: 'the=3\ncat=2',
        note: 'Each recursive step removes one word from the sentence. A trailing space also marks the end of the last word. Grouping counts the tokens, and the result keeps the two highest counts.'
      },
      haskell: {
        file: 'wordcount.hs', effort: 2, 
        run: 'runghc wordcount.hs',
        code: `import Data.List (group, sort, sortBy)
import Data.Ord (comparing, Down (..))

text :: String
text = "the cat sat on the mat the cat"

-- group . sort puts equal words next to each other; length counts them.
counts :: [(String, Int)]
counts = [(head g, length g) | g <- group (sort (words text))]

ranked :: [(String, Int)]
ranked = sortBy (comparing (Down . snd) <> comparing fst) counts

main :: IO ()
main = mapM_ (\\(w, n) -> putStrLn (w ++ "=" ++ show n)) (take 2 ranked)`,
        expect: 'the=3\ncat=2',
        note: 'A list comprehension does the counting: sort the words, group the equal ones, take the head and the length of each group. No map is built at all — grouping a sorted list is a different algorithm from hashing.'
      },
      ocaml: {
        file: 'wordcount.ml', effort: 2, 
        run: 'ocaml wordcount.ml',
        code: `let text = "the cat sat on the mat the cat"

let () =
  let counts = Hashtbl.create 16 in
  List.iter
    (fun w ->
       let previous = try Hashtbl.find counts w with Not_found -> 0 in
       Hashtbl.replace counts w (previous + 1))
    (String.split_on_char ' ' text |> List.filter (fun w -> w <> ""));

  (* take is written out here: no dependency on a newer stdlib version. *)
  let rec take n = function
    | [] -> []
    | x :: xs -> if n <= 0 then [] else x :: take (n - 1) xs in

  let pairs = Hashtbl.fold (fun w n acc -> (w, n) :: acc) counts [] in
  let ranked = List.sort (fun (w1, n1) (w2, n2) ->
      if n1 <> n2 then compare n2 n1 else compare w1 w2) pairs in
  List.iter (fun (w, n) -> Printf.printf "%s=%d\\n" w n) (take 2 ranked)`,
        expect: 'the=3\ncat=2',
        note: 'The standard library puts a hash table in front of you (Hashtbl) and an association list behind it, and exceptions carry the "not found" case — the same pattern OCaml uses to implement its own containers.'
      },
      prolog: {
        file: 'wordcount.pl', effort: 3, 
        run: 'swipl -q -g main -t halt wordcount.pl',
        code: `:- use_module(library(aggregate)).

main :-
    split_string("the cat sat on the mat the cat", " ", " ", Raw),
    exclude(=(""), Raw, Words),
    sort(Words, Distinct),
    findall(Key-W, (member(W, Distinct),
                    aggregate_all(count, member(W, Words), N),
                    Key is -N), Pairs),
    keysort(Pairs, Ranked),    % stable, so ties keep alphabetical order
    forall((nth1(I, Ranked, Key-W), I =< 2),
           (N is -Key, format("~s=~d~n", [W, N]))).`,
        expect: 'the=3\ncat=2',
        note: '`split_string` separates words. During backtracking, `member/2` finds each occurrence for the count. Stable `keysort` preserves alphabetical order when counts tie.'
      },
      datalog: {
        file: 'wordcount.dl', effort: 5,
        run: 'souffle wordcount.dl',
        code: `// A trailing space closes the last word.
.decl text(s:symbol)
text("the cat sat on the mat the cat ").

// Track the start of the current word and the character being read.
.decl scan(start:number, pos:number)
scan(0, 0).
scan(a, i + 1) :- scan(a, i), text(s), i < strlen(s), substr(s, i, 1) != " ".
scan(i + 1, i + 1) :- scan(_, i), text(s), i < strlen(s), substr(s, i, 1) = " ".

.decl token(pos:number, word:symbol)
token(a, substr(s, a, i - a)) :-
    scan(a, i), text(s), i < strlen(s), substr(s, i, 1) = " ", a < i.

.decl frequency(word:symbol, n:number)
frequency(w, n) :- token(_, w), n = count : { token(_, w) }.

// Count the words ahead of each candidate, breaking ties alphabetically.
.decl ahead(w:symbol, v:symbol)
ahead(w, v) :- frequency(w, n), frequency(v, m), m > n.
ahead(w, v) :- frequency(w, n), frequency(v, n), v < w.
.decl top(rank:number, line:symbol)
top(k, cat(w, "=", to_string(n))) :-
    frequency(w, n), k = 1 + count : { ahead(w, _) }, k <= 2.
.output top`,
        expect: 'top.csv\n1\tthe=3\n2\tcat=2',
        note: 'Each word position is a distinct fact. A word’s rank is one plus the number of words ahead of it by count, then alphabetically. The first column of `top.csv` holds the rank.'
      }
    }
  }
];
