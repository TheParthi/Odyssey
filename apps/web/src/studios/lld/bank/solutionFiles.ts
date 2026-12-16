import { exampleLines, javaProgram, pythonProgram, type HarnessFile } from '@odyssey/engine-lld';
import type { LanguageId } from '../../../ide/languages.js';
import type { Problem } from './LldBankView.js';

/** The reference design of one problem as files, in every language (scripts/gen-sim-refs.mjs). */
type Whole = Partial<Record<LanguageId, ReadonlyArray<HarnessFile>>>;
const loaded = new Map<string, Promise<Whole | null>>();

function load(id: string): Promise<Whole | null> {
  let p = loaded.get(id);
  if (p === undefined) {
    p = fetch(`${import.meta.env.BASE_URL}sim-refs/${id}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<Whole>) : null))
      .catch(() => null);
    loaded.set(id, p);
    // A failed read is tried again the next time it is asked for.
    void p.then((w) => w === null && loaded.delete(id));
  }
  return p;
}

export interface Solution {
  readonly files: ReadonlyArray<HarnessFile>;
  /** Java and Python come as a whole program with a main; the other two as classes only. */
  readonly runs: boolean;
}

export async function loadSolution(p: Problem, language: LanguageId): Promise<Solution | null> {
  const files = (await load(p.id))?.[language];
  if (files === undefined) return null;
  const input = { title: p.source.title, examples: exampleLines(p.cases.map((c) => c.input as unknown)) };
  if (language === 'java') return { files: javaProgram(files, input), runs: true };
  if (language === 'python') return { files: pythonProgram(files, input), runs: true };
  return { files, runs: false };
}

/** What one file is for, in a few words, read from the file itself and the problem's own notes. */
export function jobOf(file: HarnessFile, p: Problem): string {
  const name = file.name.replace(/\.\w+$/, '');
  if (/^main$/i.test(name)) return 'Starts here. Reads what is typed, calls the classes, prints the answer.';
  if (/^command$/i.test(name)) return 'Splits one typed line into its parts. In a short round, reading words with Scanner is enough.';
  const said = p.entities.find((e) => e.name === name)?.responsibility;
  if (said !== undefined) return said;
  const doc = /\/\*\*\s*([\s\S]*?)\*\/\s*(?:@\w+[^\n]*\n\s*)*(?:public |final |abstract )*(?:class|interface|enum)\b/.exec(file.content)?.[1];
  if (doc !== undefined) return doc.replace(/\s*\n\s*\*\s?/g, ' ').trim();
  const made = /\b(?:class|interface|enum)\s+\w+(?:<[^{]*?>)?(?:\s+extends\s+(\w+))?(?:\s+implements\s+(\w+(?:, \w+)*))?/.exec(file.content);
  const parent = made?.[2] ?? made?.[1];
  if (parent !== undefined) return `One kind of ${parent}.`;
  return /\binterface\s/.test(file.content) ? 'What every kind of it must be able to do.' : 'Holds its own data and the rules about it.';
}
