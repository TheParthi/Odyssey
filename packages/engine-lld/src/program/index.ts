/**
 * A problem's reference design as a whole program, the way a machine-coding round is handed in:
 * a `main` that reads typed commands and prints each answer, and one file per class behind it.
 *
 * Nothing is written twice. The reference already has an entry (`simulate(script)`) that builds the
 * services and turns each operation into one call; the program's main is that same code, with the
 * loop over a script replaced by a loop over typed lines and each output line printed. Every class
 * is the verified reference file. `program.integration.test.ts` runs the result for every problem.
 */
import type { HarnessFile } from '../harness/index.js';
import commandJava from './Command.java?raw';
import commandPy from './command.py?raw';

export type ProgramLanguage = 'java' | 'python';

const BARE = /^[A-Za-z_À-￿][^\s"=,:[\]{}\\]*$/;
const NUMERIC = /^-?[0-9]+(\.[0-9]+)?([eE][-+]?[0-9]+)?$/;

function typeValue(v: unknown): string {
  if (typeof v === 'string') return (BARE.test(v) || /^[0-9][^\s"=,:[\]{}\\]*$/.test(v)) && !NUMERIC.test(v) && !['true', 'false', 'null'].includes(v) ? v : `"${v.replace(/[\\"]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')}"`;
  if (Array.isArray(v)) return `[${v.map(typeValue).join(', ')}]`;
  if (typeof v === 'object' && v !== null) return `{${Object.entries(v).map(([k, x]) => `${typeValue(k)}: ${typeValue(x)}`).join(', ')}}`;
  return String(v);
}

/** One operation of a scenario as the line a person types: `park plate=KA-01 size=M`. */
export function typeLine(op: unknown): string {
  const { op: verb, ...rest } = op as Record<string, unknown>;
  // The chess script has moves with no name of their own.
  return [verb === undefined ? 'move' : String(verb), ...Object.entries(rest).map(([k, v]) => `${k}=${typeValue(v)}`)].join(' ');
}

/** One typed example of every command a scenario list uses, first seen first. */
export function exampleLines(scripts: ReadonlyArray<unknown>): string[] {
  const seen = new Map<string, string>();
  for (const s of scripts) {
    if (!Array.isArray(s)) continue;
    for (const o of s) {
      const line = typeLine(o);
      const verb = line.split(' ')[0] ?? '';
      const had = seen.get(verb);
      if (had === undefined) seen.set(verb, line);
    }
  }
  return [...seen.values()];
}

function between(text: string, from: string, to: string): [string, string, string] {
  const a = text.indexOf(from);
  const b = a < 0 ? -1 : text.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error(`The reference has no "${from.trim()}" … "${to.trim()}"`);
  return [text.slice(0, a), text.slice(a + from.length, b), text.slice(b + to.length)];
}

const lf = (s: string) => s.replace(/\r\n/g, '\n');
const firstUse = (main: string, f: HarnessFile): number => {
  const at = main.search(new RegExp(`\\b${f.name.replace('.java', '')}\\b`));
  return at < 0 ? Number.MAX_SAFE_INTEGER : at;
};
const deeper = (body: string, by: string) => body.split('\n').map((l) => (l === '' ? l : by + l)).join('\n');

export interface ProgramInput {
  readonly title: string;
  /** Typed examples, one per command, shown by `help`. */
  readonly examples: ReadonlyArray<string>;
}

/** The Java reference as a program: Main.java, Command.java and one file per class. */
export function javaProgram(ref: ReadonlyArray<HarnessFile>, p: ProgramInput): HarnessFile[] {
  const entry = ref.find((f) => f.name === 'Simulation.java');
  if (entry === undefined) throw new Error('No Simulation.java');
  const [head, body, tail] = between(entry.content, '  public static List<String> simulate(List<Op> script) {\n', '    return out;\n  }\n');
  const [setup, loop] = between(body, '    for (Op o : script) {\n', '\n    }\n');
  const quote = (s: string) => JSON.stringify(s);
  const main = [
    `  public static void main(String[] args) {`,
    `    Scanner in = new Scanner(System.in);`,
    setup.replace(/^ *List<String> out = new ArrayList<>\(\);\n/m, '').trimEnd(),
    `    System.out.println(${quote(`${p.title}. Type help to see the commands, exit to stop.`)});`,
    `    while (true) {`,
    `      System.out.print("> ");`,
    `      if (!in.hasNextLine()) break;`,
    `      String line = in.nextLine().trim();`,
    `      if (line.isEmpty()) continue;`,
    `      if (line.equals("exit")) break;`,
    `      if (line.equals("help")) {`,
    `        help();`,
    `        continue;`,
    `      }`,
    `      try {`,
    `        Command o = Command.read(line);`,
    deeper(loop, '  ').replaceAll('out.add(', 'System.out.println('),
    `      } catch (RuntimeException e) {`,
    `        // A wrong command must not stop the program: say why, then wait for the next one.`,
    `        System.out.println("Refused: " + e.getMessage());`,
    `      }`,
    `    }`,
    `  }`,
    ``,
    `  private static void help() {`,
    `    System.out.println("Commands, with an example of each:");`,
    ...p.examples.map((e) => `    System.out.println(${quote(`  ${e}`)});`),
    `  }`,
    ``,
  ].join('\n');
  let text = `${head}${main}${tail}`.replace('public class Simulation', 'public class Main');
  const uses = (name: string) => new RegExp(`\\b${name}\\b`).test(text.replace(/^import .*$/gm, ''));
  const imports = new Set([...[...text.matchAll(/^import (?:static )?[\w.]+;$/gm)].map((m) => m[0]).filter((i) => uses(i.replace(/;$/, '').split('.').pop() ?? '')), 'import java.util.Scanner;']);
  text = `${[...imports].sort().join('\n')}\n\n${text.replace(/^import [^\n]*\n/gm, '').trimStart()}`;
  const named = (s: string) => s.replace(/\bOp\b/g, 'Command').replace(/\bSimulation\b/g, 'Main');
  return [
    { name: 'Main.java', content: named(text) },
    // The classes main talks to come first, in the order it uses them; then the ones behind those.
    ...ref.filter((f) => f !== entry).sort((a, b) => firstUse(setup + loop, a) - firstUse(setup + loop, b)).map((f) => ({ name: f.name, content: named(f.content) })),
    { name: 'Command.java', content: lf(commandJava) },
  ];
}

/** The Python reference as a program: main.py (the classes and the loop) and command.py. */
export function pythonProgram(ref: ReadonlyArray<HarnessFile>, p: ProgramInput): HarnessFile[] {
  const entry = ref.find((f) => f.name === 'simulation.py');
  if (entry === undefined) throw new Error('No simulation.py');
  const param = /^def simulate\((\w+)\):\n/m.exec(entry.content);
  if (param === null) throw new Error('No simulate');
  const [head, body] = between(entry.content, param[0], '\n    return out\n');
  const [setup, loop] = between(`${body}\n\0`, `    for o in ${param[1]!}:\n`, '\n\0');
  const main = [
    `def show_help():`,
    `    print("Commands, with an example of each:")`,
    ...p.examples.map((e) => `    print(${JSON.stringify(`  ${e}`)})`),
    ``,
    ``,
    `def main():`,
    setup.replace(/^ *out = \[\]\n/m, '').trimEnd(),
    `    print(${JSON.stringify(`${p.title}. Type help to see the commands, exit to stop.`)})`,
    `    while True:`,
    `        try:`,
    `            line = input("> ").strip()`,
    `        except EOFError:`,
    `            break`,
    `        if line == "":`,
    `            continue`,
    `        if line == "exit":`,
    `            break`,
    `        if line == "help":`,
    `            show_help()`,
    `            continue`,
    `        try:`,
    `            o = read_command(line)`,
    deeper(loop, '    ').replaceAll('out.append(', 'print('),
    `        except Exception as e:`,
    `            # A wrong command must not stop the program: say why, then wait for the next one.`,
    `            print(f"Refused: {e}")`,
    ``,
    ``,
    `if __name__ == "__main__":`,
    `    main()`,
    ``,
  ]
    .filter((l, i, a) => !(l === '' && a[i - 1] === 'def main():'))
    .join('\n');
  const lines = head.split('\n');
  let last = -1;
  lines.forEach((l, i) => {
    if (/^(import|from) /.test(l)) last = i;
  });
  lines.splice(last + 1, 0, ...(last < 0 ? ['from command import read_command', ''] : ['', 'from command import read_command']));
  return [
    { name: 'main.py', content: `${lines.join('\n').trimEnd()}\n\n\n${main}` },
    { name: 'command.py', content: lf(commandPy) },
  ];
}
