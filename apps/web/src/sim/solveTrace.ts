import { STEPS_MARKER, TRACE_MARKER, foreignStacks, readTrace, recorder, withoutParts, type ForeignStep, type ShownValue } from '@odyssey/engine-dsa/algo';
import { SD_HARNESS, stringifyInput, toSdRunResult, type SdHarnessLanguage } from '@odyssey/engine-sysdesign';
import type { LearnerStep, TracedRun } from '@odyssey/learner-js';
import type { LanguageRunner, ProgramResult, RunOutcome, SourceFile } from '../ide/runners/types.js';

/**
 * A learner's own Java, C++ or Python `solve` for a System Design problem, run for real in the
 * browser's toolchain with every step recorded. The run comes back in the shape a JavaScript run
 * has, so the same pictures are drawn from it.
 */

export type SolveTrace =
  | { readonly ok: true; readonly run: Exclude<TracedRun, { kind: 'compile-error' }>; /** What a call gave back, by the call's last step. */ readonly gave: ReadonlyMap<number, string> }
  | { readonly ok: false; readonly heading: string; readonly message: string };

const LIMIT_MS = 5_000;

const JAVA_MAIN = `public final class SdMain {
  public static void main(String[] args) {
    Object input = Json.parse(args[0]);
    String said;
    try {
      Ody.mode = 1;
      Object answer = Solution.solve(input);
      said = "@@odyssey:out " + Json.write(answer) + "\\n@@odyssey:end\\n";
    } catch (Ody.Stop e) {
      said = "";
    } catch (RuntimeException e) {
      said = "@@odyssey:refused " + Json.quote(e.getMessage() == null ? e.getClass().getName() : e.getMessage()) + "\\n";
    } catch (Error e) {
      said = "@@odyssey:refused " + Json.quote(e.getMessage() == null ? e.getClass().getName() : e.getMessage()) + "\\n";
    }
    System.out.print(said + Ody.out());
    System.out.flush();
  }
}
`;

/** How a JSON value is shown: found by the recorder through the type's own namespace. */
const CPP_SHOW = `namespace odyssey {
inline std::string show(const Value& v, int depth = 0) {
  if (v.kind == Value::Bool) return ody::prim(v.b ? "true" : "false");
  if (v.kind == Value::Int) return ody::prim(std::to_string(v.i));
  if (v.kind == Value::Real) return ody::prim(ody::numText(v.d));
  if (v.kind == Value::Str) { std::string s; ody::str(s, v.s); return ody::prim(s); }
  if (v.kind == Value::Null) return ody::prim("null");
  if (depth >= 3) return "{\\"kind\\":\\"seen\\",\\"text\\":\\"...\\"}";
  if (v.kind == Value::List) return ody::items(v.items.begin(), v.items.end(), v.items.size(), depth);
  std::string o = "{\\"kind\\":\\"object\\",\\"className\\":null,\\"entries\\":[";
  std::size_t k = 0;
  for (; k < v.fields.size() && k < 20; k++) {
    if (k > 0) o += ',';
    o += '['; ody::str(o, v.fields[k].first); o += "," + show(v.fields[k].second, depth + 1) + "]";
  }
  return o + "],\\"more\\":" + std::to_string(v.fields.size() - k) + "}";
}
inline std::string show(const Value* const& v, int depth = 0) { return v == nullptr ? ody::prim("null") : show(*v, depth); }
}
`;
const CPP_MAIN = `
#line 1 "odyssey-harness.cpp"
int main(int argc, char** argv) {
  std::string text;
  if (argc > 1) text = argv[1];
  else for (int c = std::getchar(); c != EOF; c = std::getchar()) text += static_cast<char>(c);
  odyssey::Value input = odyssey::Parser(text).parse();
  ody::mode_ = 1;
  odyssey::Value answer = solve(input);
  ody::out();
  std::fputs(("\\n@@odyssey:out " + odyssey::toJson(answer) + "\\n@@odyssey:end\\n").c_str(), stdout);
  std::fflush(stdout);
  return 0;
}
`;

/** The files of the recording program. `content` of the learner's file keeps its line numbers. */
export function recordedFiles(language: SdHarnessLanguage, source: string, splitFrames = false): SourceFile[] {
  const r = recorder(language, source, splitFrames);
  const h = SD_HARNESS[language];
  if (language === 'java') return [{ name: h.entryFile, content: r.code }, ...h.provided, { name: 'SdMain.java', content: JAVA_MAIN }, { name: 'Ody.java', content: r.runtime }];
  if (language === 'cpp') return [{ name: 'main.cpp', content: `#include <cmath>\n#include <cstdio>\n${r.runtime}\n#include "odyssey.hpp"\n${CPP_SHOW}#line 1 "${h.entryFile}"\n${r.code}${CPP_MAIN}` }, ...h.provided];
  const plain = h.hidden[0]!.content.replace(/\r\n/g, '\n');
  // The plain main's JSON writer, and a main that records.
  const dump = plain.slice(plain.indexOf('def _dump'), plain.indexOf('def main'));
  return [
    { name: h.entryFile, content: source },
    ...h.provided,
    {
      name: 'main.py',
      content: `${r.runtime}
${dump}
def main():
    import solution
    data = json.loads(sys.argv[1] if len(sys.argv) > 1 else sys.stdin.read())
    said = ""
    sys.settrace(_tracer)
    try:
        answer = solution.solve(data)
        sys.settrace(None)
        said = "@@odyssey:out " + _dump(answer) + "\\n@@odyssey:end\\n"
    except _Stop:
        pass
    except Exception as e:
        sys.settrace(None)
        said = "@@odyssey:refused " + json.dumps(str(e) if str(e) else type(e).__name__) + "\\n"
    sys.settrace(None)
    sys.stdout.write("\\n" + said)
    _trace_out()

main()
`,
    },
  ];
}

const numeric = (v: ShownValue | undefined): string | null => (v?.kind === 'primitive' && v.text.trim() !== '' && Number.isFinite(Number(v.text)) ? v.text : null);

/**
 * The number `return <sum>;` gives back, when the sum is only recorded variables, numbers, + - *,
 * brackets and one `condition ? a : b` on a recorded true/false. Anything else: null, never a guess.
 */
export function returnedBy(line: string, vars: LearnerStep['vars']): string | null {
  if ((line.match(/\breturn\b/g) ?? []).length !== 1) return null;
  const m = /\breturn\s+([^;]+?)\s*;?\s*\}?\s*(?:\/\/.*|#.*)?$/.exec(line);
  if (m === null) return null;
  const toks: string[] = m[1]!.match(/[A-Za-z_$][\w$]*|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\S/g) ?? [];
  const held = new Map(vars.map(([k, v]) => [k, v]));
  let at = 0;
  class No extends Error {}
  const atom = (): number => {
    const t = toks[at++];
    if (t === '(') {
      const v = sum();
      if (toks[at++] !== ')') throw new No();
      return v;
    }
    if (t === '-') return -atom();
    if (t === undefined) throw new No();
    const n = /^\d/.test(t) ? t : numeric(held.get(t));
    if (n === null) throw new No();
    return Number(n);
  };
  const product = (): number => {
    let v = atom();
    while (toks[at] === '*') {
      at++;
      v *= atom();
    }
    return v;
  };
  function sum(): number {
    let v = product();
    while (toks[at] === '+' || toks[at] === '-') v = toks[at++] === '+' ? v + product() : v - product();
    return v;
  }
  const flag = held.get(toks[0] ?? '');
  try {
    let v: number;
    if (toks[1] === '?' && flag?.kind === 'primitive' && (flag.text === 'true' || flag.text === 'false')) {
      at = 2;
      const cut = toks.indexOf(':');
      if (cut < 0) return null;
      if (flag.text === 'false') at = cut + 1;
      v = sum();
      if (at !== (flag.text === 'true' ? cut : toks.length)) return null;
    } else {
      v = sum();
      if (at !== toks.length) return null;
    }
    return Number.isFinite(v) ? String(v) : null;
  } catch (e) {
    if (e instanceof No) return null;
    throw e;
  }
}

/** The recorded lines as a JavaScript run's steps: each with the live calls and what they were entered with. */
export function asLearnerSteps(source: string, all: ReadonlyArray<ForeignStep>): { steps: LearnerStep[]; gave: Map<number, string> } {
  const lines = source.split('\n');
  // Which calls are live at each step is worked out by the engine; their arguments are kept here as values, not text.
  const calls = foreignStacks(all.map((s) => ({ ...s, vars: [] })));
  const live: Array<{ fn: string; params: ReadonlyArray<string> | null; args: LearnerStep['vars'] | null; last: number }> = [];
  const steps: LearnerStep[] = [];
  const gave = new Map<number, string>();
  all.forEach((s, i) => {
    const depth = Math.max(1, s.depth);
    while (live.length > depth) live.pop();
    if (s.event === 'call') {
      live.length = Math.min(live.length, depth - 1);
      live.push({ fn: s.func, params: s.params ?? null, args: null, last: -1 });
      return;
    }
    while (live.length < depth) live.push({ fn: s.func, params: null, args: null, last: -1 });
    const top = live[depth - 1]!;
    if (s.event === 'return') {
      const told = top.last < 0 ? null : (numeric(s.returned) ?? returnedBy(lines[steps[top.last]!.line - 1] ?? '', steps[top.last]!.vars));
      if (told !== null) gave.set(top.last, told);
      live.length = depth - 1;
      return;
    }
    top.args ??= top.params === null ? s.vars : s.vars.filter(([k]) => top.params!.includes(k));
    top.last = steps.length;
    steps.push({ index: steps.length, line: s.line, vars: s.vars, ...(s.heap === undefined ? {} : { heap: s.heap }), frames: live.slice(-20).map((f) => ({ fn: f.fn, args: f.args ?? [] })), depth: calls[i]?.depth ?? depth });
  });
  return { steps, gave };
}

/** Reads one run of the recording program. */
export function readRun(source: string, o: RunOutcome): SolveTrace {
  const t = readTrace(o.stdout);
  const { steps, gave } = asLearnerSteps(source, t.steps);
  const own = withoutParts(o.stdout)
    .split('\n')
    .filter((l) => !l.startsWith(TRACE_MARKER) && !l.startsWith(STEPS_MARKER) && !l.startsWith('{"steps":') && !l.startsWith('{"steps": '))
    .join('\n');
  const r = toSdRunResult({ ...o, stdout: own });
  if (r.ok) return { ok: true, gave, run: t.cut ? { kind: 'budget', message: 'The run was very long.', steps } : { kind: 'ok', value: r.output, steps } };
  if (o.timedOut && steps.length === 0) return { ok: false, heading: 'The run did not finish.', message: `It was stopped after ${String(LIMIT_MS / 1000)} seconds. Look for a loop that never ends.` };
  return { ok: true, gave, run: { kind: t.cut ? 'budget' : 'error', message: r.error, steps } };
}

/** The Java compiler itself broke on the recorded form of a program (or made one that dies before its first step): record it the other way. */
export function brokeOnRecording(res: Pick<ProgramResult, 'kind'> & { readonly messages?: ReadonlyArray<{ readonly message: string }>; readonly runs?: ReadonlyArray<RunOutcome> }): boolean {
  if (res.kind === 'compile-error') return res.messages?.some((m) => m.message.includes('internal exception')) ?? false;
  const o = res.runs?.[0];
  return o !== undefined && o.fault !== null && !o.timedOut && readTrace(o.stdout).steps.length === 0;
}

const runners = new Map<SdHarnessLanguage, LanguageRunner>();
async function runnerOf(language: SdHarnessLanguage): Promise<LanguageRunner> {
  const had = runners.get(language);
  if (had !== undefined) return had;
  const made =
    language === 'java'
      ? (await import('../ide/runners/java/javaRunner.js')).createJavaRunner()
      : language === 'cpp'
        ? (await import('../ide/runners/cpp/cppRunner.js')).createCppRunner()
        : (await import('../ide/runners/python/pythonRunner.js')).createPythonRunner();
  runners.set(language, made);
  return made;
}

export function cancelSolveRuns(): void {
  for (const r of runners.values()) r.cancel();
}

export async function recordSolve(language: SdHarnessLanguage, source: string, input: unknown): Promise<SolveTrace> {
  const runner = await runnerOf(language);
  const run = (split: boolean): Promise<ProgramResult> => runner.run(recordedFiles(language, source, split), [stringifyInput(input)], { timeoutMs: LIMIT_MS });
  let res = await run(false);
  if (language === 'java' && brokeOnRecording(res)) res = await run(true);
  if (res.kind === 'unavailable') return { ok: false, heading: 'This run cannot be simulated.', message: res.reason };
  if (res.kind === 'compile-error') {
    const errors = res.messages.filter((m) => m.severity === 'error');
    const mine = errors.find((m) => m.file.endsWith(SD_HARNESS[language].entryFile) && m.line > 0);
    return { ok: false, heading: mine === undefined ? 'The code did not compile.' : `The code did not compile: line ${String(mine.line)} has an error.`, message: (mine ?? errors[0])?.message ?? 'The compiler gave no message.' };
  }
  const first = res.runs[0];
  return first === undefined ? { ok: false, heading: 'The run did not finish.', message: 'It was stopped before it ran.' } : readRun(source, first);
}
