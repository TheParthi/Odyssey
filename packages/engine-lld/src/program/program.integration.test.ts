/**
 * The terminal program of every problem, run for real: compiled with the local JDK (and run with
 * the local Python), given each scenario as typed lines, and what it prints compared with the
 * scenario's expected lines. The same scenarios judge the reference itself elsewhere.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { LLD_BANK } from '../bank/index.js';
import { exampleLines, javaProgram, pythonProgram, typeLine } from './index.js';

const bankDir = fileURLToPath(new URL('../bank', import.meta.url));
const refOf = (lang: string, id: string) => {
  const folder = readdirSync(join(bankDir, lang)).find((d) => d.startsWith(`l${id.slice(4)}-`))!;
  const dir = join(bankDir, lang, folder, 'ref');
  return readdirSync(dir).map((name) => ({ name, content: readFileSync(join(dir, name), 'utf8').replace(/\r\n/g, '\n') }));
};
const findJdk = (): string | null => {
  const ms = 'C:/Program Files/Microsoft';
  const all = [...(process.env['JAVA_HOME'] === undefined ? [] : [join(process.env['JAVA_HOME'], 'bin')]), ...(existsSync(ms) ? readdirSync(ms).filter((x) => x.startsWith('jdk-')).sort().reverse().map((d) => join(ms, d, 'bin')) : [])];
  for (const c of all) if (existsSync(join(c, process.platform === 'win32' ? 'javac.exe' : 'javac'))) return `${c}/`;
  return spawnSync('javac', ['-version']).status === 0 ? '' : null;
};
const jdk = findJdk();
const python = ['python', 'python3'].find((p) => spawnSync(p, ['-c', 'import sys; assert sys.version_info >= (3, 10)']).status === 0);

const made: string[] = [];
afterAll(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })));
const folder = (files: ReadonlyArray<{ name: string; content: string }>) => {
  const dir = mkdtempSync(join(tmpdir(), 'odyssey-program-'));
  made.push(dir);
  for (const f of files) writeFileSync(join(dir, f.name), f.content);
  return dir;
};

/** What was printed after the greeting, without the prompts. */
const answers = (stdout: string) => stdout.replace(/\r\n/g, '\n').split('\n').slice(1).join('\n').replace(/^(> )+/gm, '').replace(/\n+$/, '');

type Bank = ReadonlyArray<{ id: string; source: { title: string }; cases: ReadonlyArray<{ name: string; input: unknown; expected: unknown }>; invalid: ReadonlyArray<{ name: string; input: unknown; error: string }> }>;
const scriptsOf = (p: Bank[number]) => p.cases.map((c) => c.input);

function check(p: Bank[number], run: (typed: string) => { stdout: string; stderr: string }) {
  for (const c of p.cases) {
    const r = run(`${(c.input as unknown[]).map(typeLine).join('\n')}\nexit\n`);
    expect(r.stderr, c.name).toBe('');
    expect(answers(r.stdout), c.name).toBe((c.expected as string[]).join('\n'));
  }
  for (const v of p.invalid) {
    const r = run(`${(v.input as unknown[]).map(typeLine).join('\n')}\nexit\n`);
    expect(r.stderr, v.name).toBe('');
    expect(answers(r.stdout).split('\n').some((l) => l.startsWith('Refused: ') && l.includes(v.error)), `${v.name}: ${answers(r.stdout)} should say ${v.error}`).toBe(true);
  }
  const help = answers(run('help\nexit\n').stdout);
  for (const e of exampleLines(scriptsOf(p))) expect(help).toContain(e);
}

describe.skipIf(jdk === null)('the Java program of each problem, typed into', () => {
  for (const p of LLD_BANK as unknown as Bank) {
    it(`${p.id} ${p.source.title}`, () => {
      const files = javaProgram(refOf('java', p.id), { title: p.source.title, examples: exampleLines(scriptsOf(p)) });
      const dir = folder(files);
      const c = spawnSync(`${jdk!}javac`, ['--release', '11', '-encoding', 'UTF-8', ...files.map((f) => f.name)], { cwd: dir, encoding: 'utf8' });
      expect(c.stderr + c.stdout).toBe('');
      const utf8 = ['-Dfile.encoding=UTF-8', '-Dstdout.encoding=UTF-8', '-Dstderr.encoding=UTF-8', '-Dstdin.encoding=UTF-8'];
      check(p, (input) => spawnSync(`${jdk!}java`, [...utf8, '-cp', dir, 'Main'], { input, encoding: 'utf8', timeout: 20_000 }));
    }, 120_000);
  }
});

describe.skipIf(python === undefined)('the Python program of each problem, typed into', () => {
  for (const p of LLD_BANK as unknown as Bank) {
    it(`${p.id} ${p.source.title}`, () => {
      const dir = folder(pythonProgram(refOf('python', p.id), { title: p.source.title, examples: exampleLines(scriptsOf(p)) }));
      check(p, (input) => spawnSync(python!, ['-X', 'utf8', join(dir, 'main.py')], { input, encoding: 'utf8', timeout: 20_000 }));
    }, 120_000);
  }
});
