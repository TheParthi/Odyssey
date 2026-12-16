import { beforeAll, describe, expect, it } from 'vitest';
import { JavaCompiler, runJava, type TeaVMRuntime } from '../../../ide/runners/java/javaCore.js';
import { settleTyped, typedInput } from '../../../ide/runners/typed.js';
import type { SourceFile } from '../../../ide/runners/types.js';
import { withInput, withInputs } from './javaInput.js';
import { COMPILER_LANGUAGES } from './languages.js';
import { printed } from './printed.js';

/** A normal Java program, reading typed input, through the real in-browser compiler. */
const DIR_URL = new URL('../../../../public/toolchains/teavm-javac/', import.meta.url);
const nodeModule = (name: string) => import(/* @vite-ignore */ name) as Promise<Record<string, (...a: never[]) => unknown>>;
let runtime: TeaVMRuntime;
let compiler: JavaCompiler;
beforeAll(async () => {
  const v8 = (await nodeModule('node:v8')) as unknown as { setFlagsFromString(f: string): void };
  v8.setFlagsFromString('--no-liftoff');
  const fs = (await nodeModule('node:fs')) as unknown as { readFileSync(u: URL): Uint8Array };
  runtime = (await import(/* @vite-ignore */ new URL('compiler.wasm-runtime.js', DIR_URL).href)) as TeaVMRuntime;
  const read = (n: string) => new Uint8Array(fs.readFileSync(new URL(n, DIR_URL)));
  compiler = await JavaCompiler.create(runtime, { compilerWasm: read('compiler.wasm'), compileClasslib: read('compile-classlib-teavm.bin'), runtimeClasslib: read('runtime-classlib-teavm.bin') });
}, 150_000);
async function java(source: string, input: string) {
  const c = await compiler.compile(withInput(source));
  if (!c.ok) return { error: c.messages.map((m) => `${m.file}:${String(m.line)} ${m.message}`).join('\n') };
  const r = await runJava(runtime, c.wasm, input);
  return { out: r.stdout, err: r.stderr, fault: r.fault };
}

describe('Java on the compiler page', () => {
  it('runs the starter as it is', async () => {
    expect(await java(COMPILER_LANGUAGES.find((l) => l.id === 'java')!.starter, '')).toMatchObject({ out: 'Try clicking the Run button.\n' });
  }, 60_000);
  it('reads words, numbers and lines with Scanner', async () => {
    const src = `import java.util.Scanner;
public class Hello {
  public static void main(String[] args) {
    Scanner sc = new Scanner(System.in); // System.in "stays" in a comment
    String name = sc.nextLine();
    int a = sc.nextInt(), b = sc.nextInt();
    System.out.println("Hi " + name + ", System.in says " + (a + b));
    sc.close();
  }
}`;
    expect(await java(src, 'Ana Rao\n3 4\n')).toMatchObject({ out: 'Hi Ana Rao, System.in says 7\n' });
  }, 60_000);
  it('reads lines with BufferedReader', async () => {
    const src = `import java.io.*;
class Main {
  public static void main(String[] args) throws IOException {
    BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
    String l; int n = 0;
    while ((l = br.readLine()) != null) n += l.length();
    System.out.println(n);
  }
}`;
    expect(await java(src, 'abc\nde')).toMatchObject({ out: '5\n' });
  }, 60_000);
  it('names the learner’s own line when the code is wrong, and says when input runs out', async () => {
    const bad = await java('import java.util.Scanner;\nclass Main {\n  public static void main(String[] a) {\n    Scanner s = new Scanner(System.in);\n    int x = "no";\n  }\n}', '');
    expect(bad.error).toContain('Main.java:5');
    const dry = await java('import java.util.*;\nclass Main { public static void main(String[] a) { System.out.println(new Scanner(System.in).nextInt()); } }', '');
    expect(dry.err).toContain('asked for more input');
  }, 60_000);
});

describe('what a JavaScript program prints', () => {
  it('is written as a console writes it', () => {
    const self: Record<string, unknown> = { a: 1 };
    self['me'] = self;
    expect([printed('x'), printed([1, 'a', null]), printed({ a: { b: 2 }, 'c-d': [] }), printed(new Map([['k', 1]])), printed(self)]).toEqual(['x', "[ 1, 'a', null ]", "{ a: { b: 2 }, 'c-d': [] }", "Map(1) { 'k' => 1 }", '{ a: 1, me: [Circular] }']);
  });
});

describe('a Java program typed into as it runs', () => {
  const open = async (files: ReadonlyArray<SourceFile>) => {
    const c = await compiler.compile(withInputs(files));
    expect(c.messages.map((m) => `${m.file}:${String(m.line)} ${m.message}`)).toEqual([]);
    if (!c.ok) throw new Error('not compiled');
    return async (text: string, over = false) => settleTyped(await runJava(runtime, c.wasm, typedInput(text, over)));
  };
  it('stops where it waits, goes on with each line, and ends when the input does', async () => {
    const run = await open([{ name: 'Main.java', content: `import java.util.*;
public class Main {
  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    System.out.print("Name: ");
    String name = in.nextLine();
    System.out.print("Age: ");
    int age = in.nextInt();
    System.out.println(name + " is " + age);
    while (in.hasNext()) try { System.out.println("got " + in.nextInt()); } catch (Exception e) { System.out.println("no: " + in.next()); }
    System.out.println("bye");
  }
}` }]);
    expect(await run('')).toMatchObject({ stdout: 'Name: ', stderr: '', waiting: true, fault: null });
    expect(await run('Ana\n')).toMatchObject({ stdout: 'Name: Age: ', waiting: true });
    expect(await run('Ana\n30\n')).toMatchObject({ stdout: 'Name: Age: Ana is 30\n', waiting: true });
    expect((await run('Ana\n30\nx\n7\n')).stdout).toBe('Name: Age: Ana is 30\nno: x\ngot 7\n');
    const end = await run('Ana\n30\n', true);
    expect(end).toMatchObject({ stdout: 'Name: Age: Ana is 30\nbye\n', exitCode: 0 });
    expect(end.waiting).toBeUndefined();
  }, 60_000);
  it('waits for each line with BufferedReader too', async () => {
    const run = await open([{ name: 'Main.java', content: `import java.io.*;
public class Main {
  public static void main(String[] args) throws IOException {
    BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
    for (String l = br.readLine(); l != null; l = br.readLine()) System.out.println("[" + l + "]");
  }
}` }]);
    expect(await run('one\n')).toMatchObject({ stdout: '[one]\n', waiting: true });
    expect(await run('one\ntwo\n')).toMatchObject({ stdout: '[one]\n[two]\n', waiting: true });
  }, 60_000);
  it('runs classes in packages: Main, service, repository, entity', async () => {
    const run = await open([
      { name: 'Main.java', content: 'package club;\nimport club.service.MemberService;\nimport java.util.Scanner;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner in = new Scanner(System.in);\n    MemberService s = new MemberService();\n    while (true) { System.out.print("> "); System.out.println(s.join(in.nextLine())); }\n  }\n}' },
      { name: 'MemberService.java', content: 'package club.service;\nimport club.entity.Member;\nimport club.repository.MemberRepository;\npublic class MemberService {\n  private final MemberRepository all = new MemberRepository();\n  public String join(String name) { return all.save(new Member(name)) + " members"; }\n}' },
      { name: 'MemberRepository.java', content: 'package club.repository;\nimport club.entity.Member;\nimport java.util.*;\npublic class MemberRepository {\n  private final List<Member> all = new ArrayList<>();\n  public int save(Member m) { all.add(m); return all.size(); }\n}' },
      { name: 'Member.java', content: 'package club.entity;\npublic class Member {\n  public final String name;\n  public Member(String name) { this.name = name; }\n}' },
    ]);
    expect((await run('Ana\nRavi\n')).stdout).toBe('> 1 members\n> 2 members\n> ');
  }, 60_000);
});
