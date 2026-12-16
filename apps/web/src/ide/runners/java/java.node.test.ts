import { beforeAll, describe, expect, it } from 'vitest';
import { ALGORITHM_BY_ID, judgeForeign, languageHarness, traceForeign, type ProgramRunner } from '@odyssey/engine-dsa/algo';
import type { RunOutcome, SourceFile } from '../types.js';
import { JavaCompiler, runJava, type TeaVMRuntime } from './javaCore.js';

/**
 * The real TeaVM javac, in Node, through the same functions the worker calls, using the self-hosted
 * files in public/toolchains/teavm-javac.
 *
 * Node 24's V8 (13.6) has a bug that Chromium 159 does not: with its baseline wasm compiler
 * (Liftoff) on, the third WebAssembly generation in one process traps inside the compiler
 * ("array element access out of bounds"), even with a fresh compiler instance. Turning Liftoff off
 * avoids it (checked: six generations in a row). The flag only affects wasm compiled after it is set,
 * and this file's worker process. Without Liftoff the compiler's first load takes ~13 s.
 *
 * Node's built-ins are imported by name at run time because this package has no Node typings.
 *
 * Not tested here: System.exit, because in Node TeaVM's runtime calls process.exit (it is checked
 * in the browser instead).
 */
const SLOW = 150_000;
const DIR_URL = new URL('../../../../public/toolchains/teavm-javac/', import.meta.url);
const nodeModule = (name: string) => import(/* @vite-ignore */ name) as Promise<Record<string, (...a: never[]) => unknown>>;

let runtime: TeaVMRuntime;
let compiler: JavaCompiler;

async function compileAndRun(files: ReadonlyArray<SourceFile> | string, inputs: ReadonlyArray<string | null> = [null]) {
  const list = typeof files === 'string' ? [{ name: 'Main.java', content: files }] : files;
  const c = await compiler.compile(list);
  const runs: RunOutcome[] = [];
  if (c.ok) for (const i of inputs) runs.push(await runJava(runtime, c.wasm, i));
  return { compile: c, runs };
}

const main = (body: string, extra = '') => `import java.util.*;\npublic class Main {\n${extra}\n    public static void main(String[] args) throws Exception {\n${body}\n    }\n}\n`;

beforeAll(async () => {
  const v8 = (await nodeModule('node:v8')) as unknown as { setFlagsFromString(f: string): void };
  v8.setFlagsFromString('--no-liftoff'); // before any wasm is compiled in this process
  const fs = (await nodeModule('node:fs')) as unknown as { readFileSync(u: URL): Uint8Array };
  runtime = (await import(/* @vite-ignore */ new URL('compiler.wasm-runtime.js', DIR_URL).href)) as TeaVMRuntime;
  const read = (n: string) => new Uint8Array(fs.readFileSync(new URL(n, DIR_URL)));
  compiler = await JavaCompiler.create(runtime, {
    compilerWasm: read('compiler.wasm'),
    compileClasslib: read('compile-classlib-teavm.bin'),
    runtimeClasslib: read('runtime-classlib-teavm.bin'),
  });
}, SLOW);

describe('Java runner core (real TeaVM javac in Node)', () => {

  it('reads args[0] and prints, once per input, with statics fresh each run', async () => {
    const { compile, runs } = await compileAndRun(
      main('        counter++;\n        String[] p = args[0].trim().split(" ");\n        System.out.println(Long.parseLong(p[0]) + Long.parseLong(p[1]));\n        System.out.println("run " + counter);', '    static int counter = 0;'),
      ['2 3', '-7 100', '1000000000000 1'],
    );
    expect(compile.ok).toBe(true);
    expect(runs.map((r) => r.stdout)).toEqual(['5\nrun 1\n', '93\nrun 1\n', '1000000000001\nrun 1\n']);
    for (const r of runs) expect(r).toMatchObject({ exitCode: 0, fault: null, timedOut: false, stderr: '' });
  }, SLOW);

  it('compiles several files in the default package', async () => {
    const { compile, runs } = await compileAndRun([
      { name: 'Main.java', content: 'public class Main { public static void main(String[] a) { System.out.println(Util.twice(21) + " " + new Point(1, 2)); } }' },
      { name: 'Util.java', content: 'class Util { static int twice(int x) { return 2 * x; } }' },
      { name: 'Point.java', content: 'record Point(int x, int y) {}' },
    ]);
    expect(compile.ok).toBe(true);
    expect(runs[0]?.stdout).toBe('42 Point[x=1, y=2]\n');
  }, SLOW);

  it('maps a javac error to file, line and column', async () => {
    const { compile } = await compileAndRun([
      { name: 'Main.java', content: 'public class Main {\n  public static void main(String[] a) {\n    System.out.println(Helper.x());\n  }\n}\n' },
      { name: 'Helper.java', content: 'class Helper {\n  static int x() {\n    int y = "no";\n    return y;\n  }\n}\n' },
    ]);
    expect(compile.ok).toBe(false);
    expect(compile.messages).toContainEqual(expect.objectContaining({ file: 'Helper.java', line: 3, column: 13, severity: 'error', message: expect.stringMatching(/incompatible types/) }));
  }, SLOW);

  it('refuses a package line before javac sees it, naming the line', async () => {
    const { compile } = await compileAndRun('// hi\npackage app;\npublic class Main { public static void main(String[] a) {} }');
    expect(compile.ok).toBe(false);
    expect(compile.messages[0]).toMatchObject({ file: 'Main.java', line: 2, severity: 'error' });
  }, SLOW);

  it('reports an uncaught exception as a fault with its class and message, keeping what was printed', async () => {
    const { runs } = await compileAndRun(main('        System.out.println("before");\n        int[] x = new int[2];\n        x[Integer.parseInt(args[0])] = 1;'), ['5', '1']);
    expect(runs[0]).toMatchObject({ stdout: 'before\n', exitCode: 1, timedOut: false });
    expect(runs[0]?.fault).toMatch(/^Uncaught exception: java\.lang\.ArrayIndexOutOfBoundsException/);
    expect(runs[0]?.stderr).toMatch(/^Exception in thread "main" java\.lang\.ArrayIndexOutOfBoundsException/);
    expect(runs[1]).toMatchObject({ stdout: 'before\n', exitCode: 0, fault: null });
  }, SLOW);

  it('lets a program catch implicit exceptions (NPE, /0, index) and read getMessage', async () => {
    const body = `        String s = args[0].isEmpty() ? "" : null;
        int z = args[0].length() - 1;
        int[] arr = new int[1];
        try { s.length(); } catch (NullPointerException e) { System.out.println("npe"); }
        try { System.out.println(5 / z); } catch (ArithmeticException e) { System.out.println("div " + e.getMessage()); }
        try { arr[3] = 1; } catch (ArrayIndexOutOfBoundsException e) { System.out.println("aioobe"); }
        try { throw new IllegalStateException("m1"); } catch (Exception e) { System.out.println(e.getMessage()); }`;
    const { runs } = await compileAndRun(main(body), ['x']);
    // A TeaVM gap: the JVM's message here is "/ by zero"; TeaVM's implicit ArithmeticException has none.
    expect(runs[0]).toMatchObject({ stdout: 'npe\ndiv null\naioobe\nm1\n', fault: null, exitCode: 0 });
  }, SLOW);

  it('reports runaway recursion as a fault, not a throw', async () => {
    const { runs } = await compileAndRun(main('        System.out.println(f(0));', '    static int f(int n) { return f(n + 1) + 1; }'), [null]);
    expect(runs[0]?.fault).toMatch(/recursion/);
    expect(runs[0]?.exitCode).toBeNull();
  }, SLOW);

  it('supports the library calls the DSA harness and typical solutions use', async () => {
    const body = `        System.out.println(Long.parseLong("-9000000000") + " " + Double.parseDouble("2.5e3") + " " + Double.toString(0.1) + " " + Integer.toHexString(255));
        System.out.println(new StringBuilder("ab").append(1).reverse() + " " + "hello".substring(1, 3) + "hello".charAt(4));
        System.out.printf("%d %s %.2f%n", 3, "x", 3.14159);
        System.out.println(String.format("%5d|", 42) + Integer.sum(2, 3));
        Map<String, Integer> m = new TreeMap<>(); m.put("b", 2); m.put("a", 1);
        List<Integer> l = new ArrayList<>(List.of(3, 1, 2)); Collections.sort(l);
        PriorityQueue<Integer> pq = new PriorityQueue<>(Comparator.reverseOrder()); pq.addAll(l);
        System.out.println(m + " " + l + " " + pq.poll() + " " + Arrays.toString(new int[]{1, 2}) + " " + l.stream().mapToInt(Integer::intValue).sum());`;
    const { compile, runs } = await compileAndRun(main(body));
    expect(compile.ok).toBe(true);
    expect(runs[0]).toMatchObject({ fault: null, exitCode: 0, stdout: '-9000000000 2500.0 0.1 ff\n1ba elo\n3 x 3.14\n   42|5\n{a=1, b=2} [1, 2, 3] 3 [1, 2] 6\n' });
  }, SLOW);

  it('has no Scanner, and System.in cannot be read', async () => {
    const { compile } = await compileAndRun(main('        Scanner sc = new Scanner(System.in);'));
    expect(compile.ok).toBe(false);
    expect(compile.messages[0]?.message).toMatch(/cannot find symbol[\s\S]*Scanner/);
    const { runs } = await compileAndRun(main('        System.out.println(System.in.read());'));
    expect(runs[0]?.fault).toMatch(/Uncaught exception/);
  }, SLOW);
});

// B's DSA harness (engine-dsa judge/foreign), judged end to end by the real compiler.
const SOLUTIONS: Readonly<Record<string, string>> = {
  kadane: 'class Solution {\n    public int solve(int[] nums) {\n        int best = nums[0], cur = 0;\n        for (int x : nums) { cur = Math.max(x, cur + x); best = Math.max(best, cur); }\n        return best;\n    }\n}\n',
  'longest-common-prefix': 'class Solution {\n    public String solve(String[] words) {\n        if (words.length == 0) return "";\n        String p = words[0];\n        for (String w : words) { int i = 0; while (i < p.length() && i < w.length() && p.charAt(i) == w.charAt(i)) i++; p = p.substring(0, i); }\n        return p;\n    }\n}\n',
  'median-two-sorted': 'import java.util.*;\nclass Solution {\n    public double solve(int[] arr1, int[] arr2) {\n        int[] all = new int[arr1.length + arr2.length];\n        System.arraycopy(arr1, 0, all, 0, arr1.length);\n        System.arraycopy(arr2, 0, all, arr1.length, arr2.length);\n        Arrays.sort(all);\n        int n = all.length;\n        return n % 2 == 1 ? all[n / 2] : (all[n / 2 - 1] + (double) all[n / 2]) / 2.0;\n    }\n}\n',
  'pow-x-n': 'class Solution {\n    public double solve(double x, int n) {\n        return Math.pow(x, n);\n    }\n}\n',
};

describe("B's DSA Java harness through the real compiler", () => {
  const runner: ProgramRunner = {
    async run(files, inputs) {
      const c = await compiler.compile(files);
      if (!c.ok) return { kind: 'compile-error', messages: c.messages, compileMs: c.compileMs };
      const runs: RunOutcome[] = [];
      for (const i of inputs) runs.push(await runJava(runtime, c.wasm, i));
      return { kind: 'ran', messages: c.messages, compileMs: c.compileMs, runs };
    },
  };

  for (const [id, source] of Object.entries(SOLUTIONS)) {
    it(`judges a correct ${id} as passing every test`, async () => {
      const def = ALGORITHM_BY_ID.get(id);
      if (def === undefined) throw new Error(`no problem ${id}`);
      const h = languageHarness(def as never, 'java');
      expect(h.refused).toBeUndefined();
      const r = await judgeForeign(def as never, 'java', source, runner, { hidden: 8, timeoutMs: 5000 });
      if (r.kind !== 'judged') throw new Error(`${id}: ${r.kind} ${JSON.stringify(r).slice(0, 600)}`);
      const bad = r.outcomes.filter((o) => o.status !== 'pass').map((o) => `${o.name}: ${o.status} ${o.message ?? ''} expected ${o.expected} got ${o.got ?? ''} stderr ${o.stderr}`);
      expect(bad).toEqual([]);
      expect(r.passed).toBe(r.total);
    }, SLOW);
  }
});

// C's LLD Java harness (engine-lld LLD_HARNESS.java), as the LLD page builds it (script as args[0]).
// Five references across different problems: a state machine, money, a 9-class design, concurrency
// shapes and a larger platform. Each must pass every scenario AND refuse every invalid script.
const LLD_REFS = import.meta.glob('../../../../../../packages/engine-lld/src/bank/java/*/ref/*.java', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const LLD_SAMPLE = ['l01-vending-machine', 'l05-bank-account', 'l09-parking-lot', 'l20-rate-limiter', 'l30-expense-management-platform'] as const;

describe("C's LLD Java harness through the real compiler", () => {
  for (const folder of LLD_SAMPLE) {
    const id = `lld-${folder.slice(1, 3)}`;
    it(`runs the ${id} Java reference and judges every scenario as passing`, async () => {
      const { javaProgram } = await import('../../../studios/lld/bank/practice/runners.js');
      const { lldBank, judgeScenarios, toRunResult } = await import('@odyssey/engine-lld');
      const learner = Object.entries(LLD_REFS)
        .filter(([path]) => path.includes(`/java/${folder}/ref/`))
        .map(([path, content]) => ({ name: path.split('/').pop() ?? path, content }));
      expect(learner.length, `${folder}: no reference files`).toBeGreaterThan(0);
      const problem = (lldBank.LLD_BANK as unknown as ReadonlyArray<{ id: string; cases: { input: unknown }[]; invalid: { input: unknown }[] }>).find((p) => p.id === id);
      if (problem === undefined) throw new Error(`no ${id}`);
      const scripts = [...problem.cases.map((c) => c.input), ...problem.invalid.map((v) => v.input)];
      const c = await compiler.compile(javaProgram(learner));
      if (!c.ok) throw new Error(`${id}: ${JSON.stringify(c.messages).slice(0, 800)}`);
      const results = new Map<unknown, ReturnType<typeof toRunResult>>();
      for (const s of scripts) results.set(s, toRunResult(await runJava(runtime, c.wasm, JSON.stringify(s))));
      const report = await judgeScenarios(problem as never, (s) => results.get(s) ?? { ok: false, error: 'did not run' });
      const bad = report.results.filter((r) => r.status !== 'pass').map((r) => `${r.name}: ${r.status} ${r.error ?? ''} ${JSON.stringify(r.got ?? '').slice(0, 200)}`);
      expect(bad, id).toEqual([]);
      expect(report.passed).toBe(report.total);
      console.log(`${id} (${String(learner.length)} files): ${String(report.passed)}/${String(report.total)} scenarios`);
    }, SLOW);
  }
});

describe('recording a Java run', () => {
  // Each of these once failed only when recorded: a loop nest TeaVM cannot generate inside
  // `try`, two initializers in a `? :` without braces, a `? :` in a for loop's header,
  // and a byte[][][] among the fields (a run-time failure).
  for (const [id, key, answer] of [
    ['determine-simple-graph', 'optimal', 'true'],
    ['tree-diameter-edge-list', 'optimal', '5'],
    ['minimum-flips-in-binary-tree-to-get-result', 'optimal', '1'],
    ['boundary-of-binary-tree', 'brute', null],
    ['check-if-there-is-a-path-with-equal-number-of-0s-and-1s', 'better', null],
  ] as const) {
    it(`records ${id}`, async () => {
      const fs = (await nodeModule('node:fs')) as unknown as { readFileSync(u: URL, e: string): string };
      const source = fs.readFileSync(new URL(`../../../../../../packages/engine-dsa/refs/java/${key}/${id}.java`, import.meta.url), 'utf8');
      const def = ALGORITHM_BY_ID.get(id);
      if (def === undefined) throw new Error(`no ${id}`);
      const runner: ProgramRunner = {
        run: async (files, inputs) => {
          const c = await compiler.compile(files);
          if (!c.ok) return { kind: 'compile-error', messages: c.messages, compileMs: c.compileMs };
          return { kind: 'ran', messages: c.messages, compileMs: c.compileMs, runs: [await runJava(runtime, c.wasm, inputs[0] ?? null)] };
        },
      };
      const t = await traceForeign(def as never, 'java', source, runner, def.examples[0]!.raw);
      expect(t.kind, 'message' in t ? String(t.message) : '').toBe('ok');
      if (t.kind !== 'ok') return;
      if (answer !== null) expect(t.answer).toBe(answer);
      expect(t.steps.length).toBeGreaterThan(5);
      // The call stack stays whole: the first function entered is the last one left (unless the record was full).
      expect(t.steps[0]).toMatchObject({ event: 'call', func: 'solve', depth: 1 });
      if (!t.cut) expect(t.steps.at(-1)).toMatchObject({ event: 'return', func: 'solve', depth: 1 });
    }, SLOW);
  }
});
