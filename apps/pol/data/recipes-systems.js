/* ---------------------------------------------------------------------------
 * recipes-systems.js — tasks 12–13: concurrency, and graph reachability.
 * The second is the flagship comparison of the whole app: the same answer
 * costs ten lines of BFS in an imperative language and three lines of rules
 * in SQL, Prolog and Datalog.
 * ------------------------------------------------------------------------- */
window.RECIPES_SYSTEMS = [
  {
    id: 'concurrency',
    group: 'Systems reality',
    title: 'Concurrency',
    prompt: 'Compute the sum of 1 to 4 with two workers or concurrent tasks: one takes 1 and 2, the other 3 and 4. Combine their contributions and print total=10. State whether the example uses parallel execution, interleaving, shared memory or message passing.',
    why: 'A correct total depends on who can write each result and when it is safe to read. Find where each example starts two workers, then find the step that waits for them.',
    takeaway: 'Look at where the subtotals go and who waits. Assembly uses two memory slots and SWI-Prolog returns two exit terms. For SQLite and Soufflé, Bash starts two processes and waits for both, then the query or rule combines their results. JavaScript interleaves tasks on one event loop. The same total cannot tell us whether two cores ran at the same time.',
    snippets: {
      asm: {
        file: 'concurrency.s', effort: 5,
        run: 'clang -arch arm64 -pthread concurrency.s -o concurrency && ./concurrency',
        code: `.text
    .globl _main
_main:
    stp  x29, x30, [sp, #-16]!
    mov  x29, sp
    sub  sp, sp, #32              // two thread handles and a join status

    mov  x0, sp
    mov  x1, #0
    adrp x2, worker@PAGE
    add  x2, x2, worker@PAGEOFF
    adrp x3, leftJob@PAGE
    add  x3, x3, leftJob@PAGEOFF
    bl   _pthread_create
    cbnz w0, Lfail

    add  x0, sp, #8
    mov  x1, #0
    adrp x2, worker@PAGE
    add  x2, x2, worker@PAGEOFF
    adrp x3, rightJob@PAGE
    add  x3, x3, rightJob@PAGEOFF
    bl   _pthread_create
    cbnz w0, LjoinFirst

    ldr  x0, [sp]
    mov  x1, #0
    bl   _pthread_join
    str  w0, [sp, #16]
    ldr  x0, [sp, #8]
    mov  x1, #0
    bl   _pthread_join
    cbnz w0, Lfail
    ldr  w8, [sp, #16]
    cbnz w8, Lfail

    // Only read the results after both joins have succeeded.
    adrp x8, leftJob@PAGE
    add  x8, x8, leftJob@PAGEOFF
    adrp x9, rightJob@PAGE
    add  x9, x9, rightJob@PAGEOFF
    ldr  x8, [x8, #16]
    ldr  x9, [x9, #16]
    add  x8, x8, x9
    str  x8, [sp]
    adrp x0, fmt@PAGE
    add  x0, x0, fmt@PAGEOFF
    bl   _printf
    mov  w0, #0
    b    Ldone
LjoinFirst:                      // second creation failed
    ldr  x0, [sp]
    mov  x1, #0
    bl   _pthread_join
Lfail:
    mov  w0, #1
Ldone:
    mov  sp, x29
    ldp  x29, x30, [sp], #16
    ret

// Each thread receives a different record, with its own result slot.
worker:
    ldp  x8, x9, [x0]
    add  x8, x8, x9
    str  x8, [x0, #16]
    mov  x0, #0
    ret

    .data
    .p2align 3
leftJob:  .quad 1, 2, 0
rightJob: .quad 3, 4, 0
fmt:      .asciz "total=%ld\\n"`,
        expect: 'total=10',
        note: 'Two calls to `pthread_create` start threads that share memory but write separate subtotals. The main thread waits for both with `pthread_join` before reading either value. The operating system can schedule them on different cores.'
      },
      c: {
        file: 'concurrency.c', effort: 3, 
        run: 'clang -pthread concurrency.c -o concurrency && ./concurrency',
        code: `#include <pthread.h>
#include <stdio.h>

static int total = 0;                             /* shared, and unsafe alone */
static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;

struct range { int lo, hi; };

void *worker(void *arg) {
    struct range *r = arg;
    int subtotal = 0;                             /* local: no sharing needed */
    for (int i = r->lo; i <= r->hi; i++) subtotal += i;

    pthread_mutex_lock(&lock);                    /* the guard is manual */
    total += subtotal;
    pthread_mutex_unlock(&lock);
    return NULL;
}

int main(void) {
    struct range a = {1, 2}, b = {3, 4};
    pthread_t t1, t2;

    pthread_create(&t1, NULL, worker, &a);
    pthread_create(&t2, NULL, worker, &b);
    pthread_join(t1, NULL);
    pthread_join(t2, NULL);

    printf("total=%d\\n", total);
    return 0;
}`,
        expect: 'total=10',
        note: 'Every piece is explicit: the thread handle, the lock, the struct passed as an opaque pointer. Forget the unlock on one path and the program hangs, with nothing in the type system to warn you.'
      },
      cpp: {
        file: 'concurrency.cpp', effort: 2, 
        run: 'clang++ -std=c++20 -pthread concurrency.cpp -o concurrency && ./concurrency',
        code: `#include <iostream>
#include <mutex>
#include <thread>

int total = 0;
std::mutex lock;

void worker(int lo, int hi) {
    int subtotal = 0;
    for (int i = lo; i <= hi; ++i) subtotal += i;
    std::lock_guard<std::mutex> guard(lock);   // RAII: unlocked on every exit path
    total += subtotal;
}

int main() {
    std::thread t1(worker, 1, 2);
    std::thread t2(worker, 3, 4);
    t1.join();
    t2.join();
    std::cout << "total=" << total << std::endl;
}`,
        expect: 'total=10',
        note: 'The lock_guard is the C version with the failure mode removed: the destructor unlocks, so an exception or an early return cannot leave the lock held. This is RAII doing what it does best.'
      },
      rust: {
        file: 'concurrency.rs', effort: 3, 
        run: 'rustc concurrency.rs -o concurrency && ./concurrency',
        code: `use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let total = Arc::new(Mutex::new(0));          // shared ownership + a lock
    let mut handles = Vec::new();

    for (lo, hi) in [(1, 2), (3, 4)] {
        let total = Arc::clone(&total);            // one reference per thread
        handles.push(thread::spawn(move || {
            let subtotal: i32 = (lo..=hi).sum();
            *total.lock().unwrap() += subtotal;
        }));
    }

    for handle in handles {
        handle.join().unwrap();
    }

    println!("total={}", *total.lock().unwrap());
}`,
        expect: 'total=10',
        note: 'Arc and Mutex are not decoration: without them the closure cannot capture the shared value at all, because the compiler proves no two threads may hold a mutable reference to it. Data races are a compile error, so most of "concurrent programming" here is arguing with the compiler instead of debugging at 3am.'
      },
      blood: {
        file: 'concurrency.blood', effort: 3,
        run: 'blood run --offline concurrency.blood',
        code: `namespace concurrency

fn sum(a: u64, b: u64) -> u64 { a + b }

fn combine() -> u64 needs { std.tasks.Tasks } {
    scope {
        let left = fork { sum(1, 2) }
        let right = fork { sum(3, 4) }
        let a = std.tasks.Task.join_ok(move left)
        let b = std.tasks.Task.join_ok(move right)
        a + b
    }
}

pub fn main()
    needs { std.sys.Stdio }
    fails { std.sys.IoError } {
    provide { std.tasks.PoolTasks } {
        let total = combine()
        std.sys.Stdio.write_out("total=$total\\n")?
    }
}`,
        expect: 'total=10',
        note: 'Two `fork` calls start independent tasks in a scope. `PoolTasks` permits parallel work on native threads. Their schedules can overlap, but this output cannot prove overlap. Each `join_ok` consumes one handle. Only the parent combines results, with no shared mutable sum.'
      },
      go: {
        file: 'concurrency.go', effort: 1, 
        run: 'go run concurrency.go',
        code: `package main

import (
	"fmt"
	"sync"
)

func main() {
	total := 0
	var lock sync.Mutex
	var wg sync.WaitGroup

	for _, r := range [][2]int{{1, 2}, {3, 4}} {
		wg.Add(1)
		go func(lo, hi int) {              // "go" is a keyword, not a library call
			defer wg.Done()
			subtotal := 0
			for i := lo; i <= hi; i++ {
				subtotal += i
			}
			lock.Lock()
			total += subtotal
			lock.Unlock()
		}(r[0], r[1])
	}

	wg.Wait()
	fmt.Printf("total=%d\\n", total)
}`,
        expect: 'total=10',
        note: 'Goroutines are cheap enough to launch thousands, and the runtime schedules them onto the available cores — the language has the primitive, not just the library. The idiomatic alternative to the mutex is a channel that carries the subtotals to one owner.'
      },
      java: {
        file: 'Concurrency.java', effort: 2, 
        run: 'java Concurrency.java',
        code: `import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

public class Concurrency {
    public static void main(String[] args) throws Exception {
        AtomicInteger total = new AtomicInteger();
        ExecutorService pool = Executors.newFixedThreadPool(2);

        for (int[] range : new int[][]{{1, 2}, {3, 4}}) {
            pool.submit(() -> {
                int subtotal = 0;
                for (int i = range[0]; i <= range[1]; i++) subtotal += i;
                total.addAndGet(subtotal);          // atomic: no lock in the code
            });
        }

        pool.shutdown();
        pool.awaitTermination(5, TimeUnit.SECONDS);
        System.out.printf("total=%d%n", total.get());
    }
}`,
        expect: 'total=10',
        note: 'AtomicInteger hides the read-modify-write behind one method call, and the executor hides thread lifetime behind a pool. Java\'s real advantage is the memory model: since Java 5 the specification tells you exactly what other threads are guaranteed to see.'
      },
      csharp: {
        file: 'Program.cs', effort: 1, 
        run: 'dotnet run Program.cs',
        code: `using System.Threading;
using System.Threading.Tasks;

int total = 0;

var tasks = new[] { (1, 2), (3, 4) }.Select(async range =>
{
    await Task.Yield();                        // let both tasks start
    int subtotal = 0;
    for (int i = range.Item1; i <= range.Item2; i++) subtotal += i;
    Interlocked.Add(ref total, subtotal);      // atomic read-modify-write
});

await Task.WhenAll(tasks);
Console.WriteLine($"total={total}");`,
        expect: 'total=10',
        note: 'async/await is built into the language, so concurrency is expressed as ordinary control flow. Task.WhenAll is the join, and Interlocked is the lock you do not have to remember to release.'
      },
      python: {
        file: 'concurrency.py', effort: 2,
        run: 'python3 concurrency.py',
        code: `import threading

total = 0
lock = threading.Lock()

def worker(lo, hi):
    global total
    subtotal = sum(range(lo, hi + 1))          # pure work, no shared state
    with lock:
        total += subtotal

threads = [threading.Thread(target=worker, args=(1, 2)),
           threading.Thread(target=worker, args=(3, 4))]
for t in threads: t.start()
for t in threads: t.join()

print(f"total={total}")
print("the GIL means these two threads never run bytecode at the same time")`,
        expect: ['total=10', 'the GIL means these two threads never run bytecode at the same time'].join('\n'),
        note: 'Threads exist and the lock is the same object C uses, but CPython serialises bytecode execution behind the global interpreter lock — so this program is concurrent, not parallel. For CPU-bound work the answer is multiprocessing, and free-threaded builds now remove the GIL entirely.'
      },
      js: {
        file: 'concurrency.js', effort: 2,
        run: 'node concurrency.js',
        code: `let total = 0;

async function worker(lo, hi) {
  let subtotal = 0;
  for (let i = lo; i <= hi; i++) subtotal += i;
  await new Promise(resolve => setImmediate(resolve));  // give the loop a turn
  total += subtotal;
}

(async () => {
  await Promise.all([worker(1, 2), worker(3, 4)]);
  console.log('total=%d', total);
  console.log('one thread, one event loop: the workers interleaved, they did not race');
})();`,
        expect: ['total=10', 'one thread, one event loop: the workers interleaved, they did not race'].join('\n'),
        note: 'There is no shared-memory hazard because there is only one thread: `await` yields to the event loop, and the two additions happen one after the other. Real parallelism needs worker_threads or a child process, and with it comes back every problem the single thread was hiding.'
      },
      bash: {
        file: 'concurrency.sh', effort: 3, 
        run: 'bash concurrency.sh',
        code: `#!/usr/bin/env bash
out=$(mktemp)
sum_range() {                              # each job is a separate PROCESS
  local lo=$1 hi=$2 s=0 i
  for (( i=lo; i<=hi; i++ )); do s=$(( s + i )); done
  echo "$s" >> "$out"                      # the file system is the shared state
}

sum_range 1 2 &
sum_range 3 4 &
wait                                       # the shell's join

total=$(awk '{ s += $1 } END { print s }' "$out")
rm -f "$out"
printf 'total=%s\\n' "$total"`,
        expect: 'total=10',
        note: 'Background jobs can run in parallel. Separate files carry the subtotals in this example. Processes can still race on shared files or other external resources; isolation of local variables does not remove every race.'
      },
      sql: {
        file: 'concurrency.sql', effort: 4,
        run: `bash -c '
set -eu
d=$(mktemp -d)
cleanup() { rm -f "$d/a" "$d/b"; rmdir "$d"; }
trap cleanup EXIT
work() {
  sqlite3 -bail :memory: -cmd ".parameter set :worker $1" < concurrency.sql
}
work 1 > "$d/a" & left=$!
work 2 > "$d/b" & right=$!
status=0
wait "$left" || status=1
wait "$right" || status=1
[ "$status" = 0 ]
sqlite3 -bail :memory: \\
  -cmd ".parameter set :a $(cat "$d/a")" \\
  -cmd ".parameter set :b $(cat "$d/b")" < concurrency.sql
'`,
        code: `-- Each worker receives a batch number. The final call gets two sums.
WITH jobs(batch, n) AS (
  VALUES (1, 1), (1, 2), (2, 3), (2, 4)
)
SELECT sum(n) FROM jobs WHERE batch = :worker GROUP BY batch
UNION ALL
SELECT 'total=' || (:a + :b)
WHERE :a IS NOT NULL AND :b IS NOT NULL;`,
        expect: 'total=10',
        note: 'Save the query and copy the entire Bash command. Bash launches two SQLite processes with separate in-memory databases. Each writes one subtotal to a file. After both finish, a third call binds these values to `:a` and `:b` and adds them in SQL.'
      },
      haskell: {
        file: 'concurrency.hs', effort: 2, 
        run: 'runghc concurrency.hs',
        code: `import Control.Concurrent (forkIO)
import Control.Concurrent.STM
import Control.Monad (when)

main :: IO ()
main = do
  total <- newTVarIO 0                      -- transactional variables
  done  <- newTVarIO 0

  let worker lo hi = forkIO $ do
        let subtotal = sum [lo .. hi :: Int]
        atomically $ do                     -- one atomic block, no lock named
          modifyTVar' total (+ subtotal)
          modifyTVar' done (+ 1)

  worker 1 2
  worker 3 4

  atomically $ do                           -- block until both workers are done
    finished <- readTVar done
    when (finished < 2) retry

  result <- readTVarIO total
  putStrLn $ "total=" ++ show result`,
        expect: 'total=10',
        note: 'STM is the distinctive part: you write the atomic block without naming a lock, and the runtime retries it if another thread interferes. Composition — two atomic blocks combined into one — is not something a mutex can do.'
      },
      ocaml: {
        file: 'concurrency.ml', effort: 3, 
        run: 'ocaml concurrency.ml',
        code: `let total = ref 0
let lock = Mutex.create ()

let worker lo hi =
  let subtotal = ref 0 in
  for i = lo to hi do subtotal := !subtotal + i done;
  Mutex.lock lock;
  total := !total + !subtotal;
  Mutex.unlock lock

let () =
  let d1 = Domain.spawn (fun () -> worker 1 2) in
  let d2 = Domain.spawn (fun () -> worker 3 4) in
  Domain.join d1;
  Domain.join d2;
  Printf.printf "total=%d\\n" !total`,
        expect: 'total=10',
        note: 'Domains are OCaml 5\'s real parallelism, and they run on separate cores with shared memory — which is why the lock is still there. Before OCaml 5 there was only one runtime lock, so threads gave you concurrency without parallelism.'
      },
      prolog: {
        file: 'concurrency.pl', effort: 3,
        run: 'swipl -q -g main -t halt concurrency.pl',
        code: `worker(X, Y) :-
    Sum is X + Y,
    thread_exit(Sum).

main :-
    thread_create(worker(1, 2), Left, []),
    thread_create(worker(3, 4), Right, []),
    thread_join(Left, LeftStatus),
    thread_join(Right, RightStatus),
    LeftStatus = exited(A),
    RightStatus = exited(B),
    Total is A + B,
    format("total=~d~n", [Total]).`,
        expect: 'total=10',
        note: 'Each SWI-Prolog thread returns its subtotal via `thread_exit/1`. The parent waits for both with `thread_join/2` and accepts only the two expected exit terms. The workers can run in parallel without a shared counter.'
      },
      datalog: {
        file: 'concurrency.dl', effort: 4,
        run: `bash -c '
set -eu
d=$(mktemp -d)
mkdir "$d/a" "$d/b"
cleanup() {
  rm -f "$d/a/part.csv" "$d/b/part.csv" "$d/part.facts"
  rmdir "$d/a" "$d/b" "$d"
}
trap cleanup EXIT
souffle -M WORKER=1 -D "$d/a" concurrency.dl & left=$!
souffle -M WORKER=2 -D "$d/b" concurrency.dl & right=$!
status=0
wait "$left" || status=1
wait "$right" || status=1
[ "$status" = 0 ]
cat "$d/a/part.csv" "$d/b/part.csv" > "$d/part.facts"
souffle -F "$d" concurrency.dl
'`,
        code: `.decl part(batch:number, subtotal:number)

#ifdef WORKER
// Each process evaluates the same rules with a different batch ID.
.decl job(batch:number, n:number)
job(1, 1). job(1, 2). job(2, 3). job(2, 4).
part(WORKER, s) :- s = sum n : { job(WORKER, n) }.
.output part
#else
// Read both worker results. A missing batch cannot produce a total.
.input part
.decl result(line:symbol)
result(cat("total=", to_string(a + b))) :- part(1, a), part(2, b).
.output result
#endif`,
        expect: 'result.csv\ntotal=10',
        note: 'Bash starts two Soufflé processes with different `WORKER` values and separate output directories. They can run in parallel. Bash waits for both, then collects their rows in `part.facts`. The final rule needs both batch IDs to derive the total.'
      }
    }
  },

  {
    id: 'graph',
    group: 'Systems reality',
    title: 'Graph reachability — imperative versus declarative',
    prompt: 'Given the directed graph a→b, b→c, a→d, d→e, find every node reachable from node a, excluding a itself, and print them in alphabetical order: reachable=b,c,d,e',
    why: 'This is the same question as the transitive closure of a relation, and it is the task where the paradigms stop being a matter of taste. In an imperative language you choose a traversal, manage a frontier and a visited set, and then argue with yourself about duplicates and ordering. In the declarative three, reachability *is* the recursive definition, and the engine is responsible for computing it.',
    takeaway: 'Assembly uses a queue for breadth-first search. SQL UNION and Datalog set semantics discard duplicates during derivation. The Prolog version uses depth-first search on this acyclic input. Sorting the answers afterward would not stop its recursion on a cycle.',
    snippets: {
      asm: {
        file: 'graph.s', effort: 5,
        run: 'clang -arch arm64 graph.s -o graph && ./graph',
        code: `.text
    .globl _main
_main:
    stp  x29, x30, [sp, #-16]!
    mov  x29, sp
    stp  x19, x20, [sp, #-16]!
    stp  x21, x22, [sp, #-16]!
    stp  x23, x24, [sp, #-16]!
    sub  sp, sp, #16

    // At most one new destination per edge, plus the source.
    adrp x8, edges@PAGE
    add  x8, x8, edges@PAGEOFF
    adrp x23, edgesEnd@PAGE
    add  x23, x23, edgesEnd@PAGEOFF
    sub  x0, x23, x8
    lsr  x0, x0, #4              // two pointers per edge
    add  x0, x0, #1
    mov  x1, #8
    bl   _calloc
    cbz  x0, Lfail
    mov  x19, x0                 // queue doubles as the visited set
    adrp x8, nodeA@PAGE
    add  x8, x8, nodeA@PAGEOFF
    str  x8, [x19]               // mark the source before visiting it
    mov  x20, #1                 // tail
    mov  x21, #0                 // head
Lvisit:
    cmp  x21, x20
    b.hs Lsort
    adrp x22, edges@PAGE
    add  x22, x22, edges@PAGEOFF
Ledge:
    cmp  x22, x23
    b.hs Ladvance
    ldr  x0, [x19, x21, lsl #3]
    ldr  x1, [x22]               // from
    bl   _strcmp
    cbnz w0, Lnext
    mov  x24, #0
Lseen:
    cmp  x24, x20
    b.hs Lappend
    ldr  x0, [x19, x24, lsl #3]
    ldr  x1, [x22, #8]           // to
    bl   _strcmp
    cbz  w0, Lnext
    add  x24, x24, #1
    b    Lseen
Lappend:
    ldr  x8, [x22, #8]
    str  x8, [x19, x20, lsl #3]
    add  x20, x20, #1
Lnext:
    add  x22, x22, #16
    b    Ledge
Ladvance:
    add  x21, x21, #1
    b    Lvisit
Lsort:
    add  x0, x19, #8             // exclude the source
    sub  x1, x20, #1
    mov  x2, #8
    adrp x3, compareNames@PAGE
    add  x3, x3, compareNames@PAGEOFF
    bl   _qsort
    adrp x0, prefix@PAGE
    add  x0, x0, prefix@PAGEOFF
    bl   _printf
    mov  x21, #1
Lprint:
    cmp  x21, x20
    b.hs Lend
    ldr  x8, [x19, x21, lsl #3]
    str  x8, [sp]
    adrp x0, item@PAGE
    add  x0, x0, item@PAGEOFF
    cmp  x21, #1
    b.ne Lemit
    add  x0, x0, #1
Lemit:
    bl   _printf
    add  x21, x21, #1
    b    Lprint
Lend:
    mov  w0, #10
    bl   _putchar
    mov  x0, x19
    bl   _free
    mov  w0, #0
    b    Ldone
Lfail:
    mov  w0, #1
Ldone:
    add  sp, sp, #16
    ldp  x23, x24, [sp], #16
    ldp  x21, x22, [sp], #16
    ldp  x19, x20, [sp], #16
    ldp  x29, x30, [sp], #16
    ret
compareNames:
    ldr  x0, [x0]
    ldr  x1, [x1]
    b    _strcmp

    .data
    .p2align 3
edges:
    .quad nodeA, nodeB
    .quad nodeB, nodeC
    .quad nodeA, nodeD
    .quad nodeD, nodeE
edgesEnd:
nodeA:  .asciz "a"
nodeB:  .asciz "b"
nodeC:  .asciz "c"
nodeD:  .asciz "d"
nodeE:  .asciz "e"
prefix: .asciz "reachable="
item:   .asciz ",%s"`,
        expect: 'reachable=b,c,d,e',
        note: 'Breadth-first search uses one queue for both pending and visited nodes. The queue grows within a bound calculated from the number of edges. Marking the source first prevents a cycle from adding it again. Only the other names are sorted.'
      },
      c: {
        file: 'graph.c', effort: 3, 
        run: 'clang graph.c -o graph && ./graph',
        code: `#include <stdio.h>

#define N 5

int main(void) {
    /* adjacency matrix: a→b, b→c, a→d, d→e */
    int adj[N][N] = {{0, 1, 0, 1, 0},   /* a → b and a → d */
                     {0, 0, 1, 0, 0},
                     {0, 0, 0, 0, 0},
                     {0, 0, 0, 0, 1},
                     {0, 0, 0, 0, 0}};

    int seen[N] = {0}, queue[N], head = 0, tail = 0;
    queue[tail++] = 0;                      /* start at a */
    seen[0] = 1;

    while (head < tail) {                   /* the frontier is an array */
        int node = queue[head++];
        for (int next = 0; next < N; next++)
            if (adj[node][next] && !seen[next]) {
                seen[next] = 1;             /* mark on push, not on pop */
                queue[tail++] = next;
            }
    }

    printf("reachable=");
    int first = 1;
    for (int i = 1; i < N; i++) {
        if (!seen[i]) continue;
        printf("%s%c", first ? "" : ",", 'a' + i);
        first = 0;
    }
    printf("\\n");
    return 0;
}`,
        expect: 'reachable=b,c,d,e',
        note: 'A breadth-first traversal: the queue, the visited array and the loop are all yours. Marking on push rather than on pop is the subtle correctness decision here — do it the other way and nodes get enqueued twice.'
      },
      cpp: {
        file: 'graph.cpp', effort: 2, 
        run: 'clang++ -std=c++20 graph.cpp -o graph && ./graph',
        code: `#include <iostream>
#include <map>
#include <queue>
#include <set>
#include <string>

int main() {
    std::map<std::string, std::vector<std::string>> graph = {
        {"a", {"b", "d"}}, {"b", {"c"}}, {"d", {"e"}}
    };

    std::queue<std::string> frontier;
    std::set<std::string> seen;                     // sorted and unique
    frontier.push("a");

    while (!frontier.empty()) {
        std::string node = frontier.front();
        frontier.pop();
        for (const auto &next : graph[node])
            if (seen.insert(next).second)           // insert tells you if it was new
                frontier.push(next);
    }

    std::cout << "reachable=";
    for (auto it = seen.begin(); it != seen.end(); ++it)
        std::cout << (it == seen.begin() ? "" : ",") << *it;
    std::cout << std::endl;
}`,
        expect: 'reachable=b,c,d,e',
        note: 'std::set gives both the visited check and the alphabetical output order in one container, since it is kept sorted. `insert().second` is the idiom for "was it new?" — one call instead of a lookup plus an insert.'
      },
      rust: {
        file: 'graph.rs', effort: 2, 
        run: 'rustc graph.rs -o graph && ./graph',
        code: `use std::collections::{HashMap, HashSet, VecDeque};

fn main() {
    let edges = [("a", "b"), ("b", "c"), ("a", "d"), ("d", "e")];

    let mut graph: HashMap<&str, Vec<&str>> = HashMap::new();
    for (from, to) in edges {
        graph.entry(from).or_default().push(to);
    }

    let mut seen: HashSet<&str> = HashSet::new();
    let mut frontier: VecDeque<&str> = VecDeque::from(["a"]);

    while let Some(node) = frontier.pop_front() {
        for next in graph.get(node).into_iter().flatten() {
            if seen.insert(next) {                 // true only the first time
                frontier.push_back(next);
            }
        }
    }

    let mut sorted: Vec<&str> = seen.into_iter().collect();
    sorted.sort_unstable();
    println!("reachable={}", sorted.join(","));
}`,
        expect: 'reachable=b,c,d,e',
        note: 'The borrow checker keeps you honest about who owns the graph while it is being traversed, and `graph.get(node).into_iter().flatten()` handles the missing-key case without a branch.'
      },
      blood: {
        file: 'graph.blood', effort: 3,
        run: 'blood run --offline graph.blood',
        code: `namespace graph

pub fn main()
    needs { std.sys.Stdio }
    fails { std.sys.IoError } {
    let edges: Vec<(str, str)> = [
        ("a", "b"), ("b", "c"), ("a", "d"), ("d", "e")
    ]
    let seen = Set.new<str>()
    seen.insert("a")
    let queue: Vec<str> = ["a"]
    let head: u64 = 0
    while head < queue.len() {
        for (src, dst) in edges {
            if src != queue[head] { continue }
            if seen.insert(dst.clone()) {
                queue.push(dst.clone())
            }
        }
        head = head + 1
    }
    let reached = queue.slice(1, queue.len())
    reached.sort()
    let names = std.text.join(reached, ",")
    std.sys.Stdio.write_out("reachable=$names\\n")?
}`,
        expect: 'reachable=b,c,d,e',
        note: 'Breadth-first search marks a node when it enters the queue. A set prevents repeat visits even if you add an edge from e back to a. Skip the first entry to exclude a, then sort the remaining nodes for display.'
      },
      go: {
        file: 'graph.go', effort: 2, 
        run: 'go run graph.go',
        code: `package main

import (
	"fmt"
	"sort"
	"strings"
)

func main() {
	graph := map[string][]string{
		"a": {"b", "d"},
		"b": {"c"},
		"d": {"e"},
	}

	seen := map[string]bool{"a": true}
	frontier := []string{"a"}

	for len(frontier) > 0 {
		node := frontier[0]
		frontier = frontier[1:]              // pop the front
		for _, next := range graph[node] {
			if !seen[next] {
				seen[next] = true
				frontier = append(frontier, next)
			}
		}
	}

	delete(seen, "a")
	reachable := make([]string, 0, len(seen))
	for node := range seen {
		reachable = append(reachable, node)
	}
	sort.Strings(reachable)
	fmt.Printf("reachable=%s\\n", strings.Join(reachable, ","))
}`,
        expect: 'reachable=b,c,d,e',
        note: 'Maps and slices do the work, with a manual pop at the front. Deleting the start node afterwards is the small annoyance of using "seen" to mean "visited including the start" — a naming decision that costs a line.'
      },
      java: {
        file: 'Graph.java', effort: 2, 
        run: 'java Graph.java',
        code: `import java.util.*;

public class Graph {
    public static void main(String[] args) {
        Map<String, List<String>> graph = Map.of(
                "a", List.of("b", "d"),
                "b", List.of("c"),
                "d", List.of("e"));

        Set<String> seen = new TreeSet<>();          // sorted + unique
        Deque<String> frontier = new ArrayDeque<>();
        frontier.add("a");

        while (!frontier.isEmpty()) {
            String node = frontier.poll();
            for (String next : graph.getOrDefault(node, List.of()))
                if (seen.add(next))                  // true only the first time
                    frontier.add(next);
        }

        System.out.println("reachable=" + String.join(",", seen));
    }
}`,
        expect: 'reachable=b,c,d,e',
        note: 'A TreeSet gives sorted uniqueness as a property of the container, and ArrayDeque is the queue. The traversal is five lines of control flow and the rest is choosing the right collection types.'
      },
      csharp: {
        file: 'Program.cs', effort: 1, 
        run: 'dotnet run Program.cs',
        code: `var graph = new Dictionary<string, string[]>
{
    ["a"] = new[] { "b", "d" },
    ["b"] = new[] { "c" },
    ["d"] = new[] { "e" },
};

var seen = new SortedSet<string>();
var frontier = new Queue<string>();
frontier.Enqueue("a");

while (frontier.Count > 0)
{
    var node = frontier.Dequeue();
    foreach (var next in graph.GetValueOrDefault(node, Array.Empty<string>()))
        if (seen.Add(next))
            frontier.Enqueue(next);
}

Console.WriteLine($"reachable={string.Join(",", seen)}");`,
        expect: 'reachable=b,c,d,e',
        note: 'The same shape as Java with shorter ceremony: SortedSet for uniqueness plus order, Queue for the frontier, and string.Join to format. This is the task where managed languages show their strength — none of the code is about memory.'
      },
      python: {
        file: 'graph.py', effort: 1, 
        run: 'python3 graph.py',
        code: `from collections import deque

graph = {"a": ["b", "d"], "b": ["c"], "d": ["e"]}

seen = set()
frontier = deque(["a"])

while frontier:
    node = frontier.popleft()
    for next_node in graph.get(node, []):
        if next_node not in seen:
            seen.add(next_node)
            frontier.append(next_node)

print(f"reachable={','.join(sorted(seen))}")`,
        expect: 'reachable=b,c,d,e',
        note: 'deque supplies the frontier and a set tracks discovered nodes. The given graph is acyclic; for cyclic graphs, mark the start as visited before traversal and exclude it from the final output.'
      },
      js: {
        file: 'graph.js', effort: 1, 
        run: 'node graph.js',
        code: `const graph = { a: ['b', 'd'], b: ['c'], d: ['e'] };

const seen = new Set();
const frontier = ['a'];

while (frontier.length > 0) {
  const node = frontier.shift();
  for (const next of graph[node] || []) {
    if (!seen.has(next)) {
      seen.add(next);
      frontier.push(next);
    }
  }
}

console.log('reachable=%s', [...seen].sort().join(','));`,
        expect: 'reachable=b,c,d,e',
        note: 'Set and Array do the job, and `shift` pops the front. The spread into an array is needed because Set has no sort method — iteration order for sets is insertion order, which here happens to be wrong, so sorting is not optional.'
      },
      bash: {
        file: 'graph.sh', effort: 4, 
        run: 'bash graph.sh',
        code: `#!/usr/bin/env bash
edges="a:b b:c a:d d:e"          # the graph as one string

front="a"
visited=""
while [[ -n $front ]]; do
  next=""
  for node in $front; do
    for edge in $edges; do
      src=\${edge%%:*}
      dst=\${edge##*:}
      if [[ $src == "$node" && " $visited $next " != *" $dst "* ]]; then
        next+="$dst "
      fi
    done
  done
  visited+="$next"
  front="$next"
done

reachable=$(echo $visited | tr ' ' '\\n' | grep -v '^$' | grep -v '^a$' | sort | paste -sd, -)
printf 'reachable=%s\\n' "$reachable"`,
        expect: 'reachable=b,c,d,e',
        note: 'The visited set is a space-delimited string and membership is a glob match — the only set primitive the shell has. It works, and every step is a string operation: this is what "no data structures" costs on a genuine algorithm.'
      },
      sql: {
        file: 'graph.sql', effort: 2, 
        run: `sqlite3 :memory: < graph.sql`,
        code: `-- Reachability is a recursive definition, and SQL has a construct for
-- exactly that. Note UNION (not UNION ALL): duplicates must disappear,
-- because a graph can have cycles.
WITH RECURSIVE edges(src, dst) AS (
  VALUES ('a', 'b'), ('b', 'c'), ('a', 'd'), ('d', 'e')
),
reachable(node) AS (
  SELECT dst FROM edges WHERE src = 'a'          -- base case
  UNION
  SELECT e.dst                                   -- recursive case
  FROM edges e JOIN reachable r ON e.src = r.node
)
SELECT 'reachable=' || group_concat(node, ',') AS result
FROM (SELECT node FROM reachable ORDER BY node);`,
        expect: 'reachable=b,c,d,e',
        note: 'No queue, no visited set, no traversal order: the CTE says "b is reachable because a→b, and anything reachable from a reachable node is reachable", and the engine iterates it to a fixpoint. The ORDER BY is needed only for presentation, because SQL results are unordered sets.'
      },
      haskell: {
        file: 'graph.hs', effort: 2, 
        run: 'runghc graph.hs',
        code: `import Data.List (intercalate, nub, sort)

edges :: [(Char, Char)]
edges = [('a', 'b'), ('b', 'c'), ('a', 'd'), ('d', 'e')]

-- One step of closure: add everything reachable from the current frontier.
step :: [Char] -> [Char]
step front = nub (front ++ [dst | (src, dst) <- edges, src \`elem\` front])

-- Iterate to a fixpoint. This is the same loop a Datalog engine runs.
closure :: [Char] -> [Char]
closure front =
  let next = step front
  in if length next == length front then front else closure next

main :: IO ()
main = putStrLn $ "reachable="
  ++ intercalate "," (map (: []) (sort (filter (/= 'a') (closure ['a']))))`,
        expect: 'reachable=b,c,d,e',
        note: 'The fixpoint loop is written by hand, because nothing in the language tells the compiler that a list comprehension over a recursive set is the thing to optimise. Note `map (: [])` — turning Char into String — and that intercalate is what join is called here.'
      },
      ocaml: {
        file: 'graph.ml', effort: 2, 
        run: 'ocaml graph.ml',
        code: `let edges = [('a', 'b'); ('b', 'c'); ('a', 'd'); ('d', 'e')]

let step front =
  List.sort_uniq compare
    (front @ List.filter_map (fun (src, dst) -> if List.mem src front then Some dst else None) edges)

let rec closure front =
  let next = step front in
  if List.length next = List.length front then front else closure next

let () =
  let reachable = List.filter (( <> ) 'a') (closure ['a']) in
  Printf.printf "reachable=%s\\n"
    (String.concat "," (List.map (String.make 1) (List.sort compare reachable)))`,
        expect: 'reachable=b,c,d,e',
        note: 'filter_map expresses "collect the successors of nodes in the frontier" in one call, and the fixpoint is recursion with an equality test. The whole algorithm is four lines of logic and four lines of formatting.'
      },
      prolog: {
        file: 'graph.pl', effort: 1, 
        run: 'swipl -q -g main -t halt graph.pl',
        code: `edge(a, b).
edge(b, c).
edge(a, d).
edge(d, e).

%% Reachability is its own definition. No traversal is mentioned anywhere.
reachable(X, Y) :- edge(X, Y).
reachable(X, Y) :- edge(X, Z), reachable(Z, Y).

main :-
    findall(Y, reachable(a, Y), Nodes),
    sort(Nodes, Sorted),               % sort/2 also removes duplicates
    atomic_list_concat(Sorted, ',', Text),
    format("reachable=~w~n", [Text]).`,
        expect: 'reachable=b,c,d,e',
        note: 'Two clauses describe reachability; SWI-Prolog normally explores them depth first. findall plus sort collects and deduplicates results for this acyclic graph. Cyclic input needs tabling or an explicit visited set.'
      },
      datalog: {
        file: 'graph.dl', effort: 1,
        expect: 'reachable.csv\nb\nc\nd\ne',
        run: 'souffle graph.dl',
        code: `.decl edge(src: symbol, dst: symbol)
edge("a", "b"). edge("b", "c"). edge("a", "d"). edge("d", "e").

// Transitive closure: the canonical Datalog program, in two rules.
.decl reachable(node: symbol)
reachable(d) :- edge("a", d).                      // base case
reachable(d) :- reachable(m), edge(m, d).          // recursive case

.output reachable`,
        note: 'This is the program Datalog exists for, and it is four lines. The engine evaluates it to a fixpoint, in parallel if it likes, and the answer is a set — no order, no duplicates, no traversal you have to get right. The same two rules appear inside SQL (as a recursive CTE), inside Prolog (as clauses) and inside the Rust compiler (polonius, for borrow checking).'
      }
    }
  }
];
