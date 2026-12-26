import { Icon } from '@odyssey/ui';
import { useEffect, useState, type ReactNode } from 'react';
import { onOutsideChange } from '../../../../account/sync/status.js';
import { useDraftFiles } from '../../../../ide/drafts.js';
import { useLanguagePreference } from '../../../../ide/languagePreference.js';
import type { LanguageId } from '../../../../ide/languages.js';
import type { CompilerMessage, SourceFile } from '../../../../ide/runners/types.js';
import { useRegisterActions } from '../../../../problem/actionsContext.js';
import { PracticeBench, type PracticeEvent } from '../../../../problem/PracticeBench.js';
import type { Problem } from '../LldBankView.js';
import { opsOf, outAt } from '../steps.js';
import { Terminal } from './Terminal.js';

/**
 * A machine-coding round as it is really held: your own Main, your own classes, your own words on
 * the screen. Nothing here grades it, because no two programs read or print the same way. The
 * terminal runs it, and "What to try" lists what an interviewer would type and what must happen.
 */

const ENTRY: Record<LanguageId, string> = { java: 'Main.java', python: 'main.py', cpp: 'main.cpp', javascript: 'main.js' };

export function ownStarter(language: LanguageId, title: string): string {
  const t = JSON.stringify(title);
  if (language === 'java')
    return `import java.util.Scanner;

// Press + above to add a file for each class: an entity, a repository, a service...
public class Main {
  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    System.out.println(${t});
    while (true) {
      System.out.print("Command: ");
      String command = in.next();
      if (command.equals("exit")) break;
      // Read the rest with in.next() or in.nextInt(), call your service, print its answer.
      System.out.println("Not written yet: " + command);
    }
  }
}
`;
  if (language === 'python')
    return `# Press + above to add a file for each class, then import it here.


def main():
    print(${t})
    while True:
        words = input("Command: ").split()
        if not words:
            continue
        if words[0] == "exit":
            break
        # words[1], words[2]... are the rest of the line. Call your service, print its answer.
        print("Not written yet:", words[0])


main()
`;
  if (language === 'cpp')
    return `// Press + above to add a header (.hpp) for each class, then #include it here.
#include <iostream>
#include <string>
using namespace std;

int main() {
  cout << ${t} << endl;
  while (true) {
    cout << "Command: ";
    string command;
    if (!(cin >> command) || command == "exit") break;
    // Read the rest with cin, call your service, print its answer.
    cout << "Not written yet: " << command << endl;
  }
}
`;
  return `// Press + above to add a file for each class. They are joined, with this one last.
console.log(${t});
while (true) {
  const line = prompt("Command: ");
  if (line === null || line === "exit") break;
  const [command, ...rest] = line.split(" ");
  // rest holds the other words. Call your service, print its answer.
  console.log("Not written yet: " + command);
}
`;
}

const newFile = (name: string): string => {
  const cls = name.replace(/\.\w+$/, '');
  if (name.endsWith('.java')) return `public class ${cls} {\n}\n`;
  if (name.endsWith('.py')) return `class ${cls}:\n    pass\n`;
  if (name.endsWith('.js')) return `class ${cls} {\n  constructor() {\n  }\n}\n`;
  return /\.(hpp|h)$/.test(name) ? `#pragma once\n\nclass ${cls} {\n public:\n};\n` : `// ${name}\n`;
};

const tickKey = (id: string) => `odyssey:lld-tried:${id}`;
function readTicks(id: string): ReadonlyArray<string> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(tickKey(id)) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function WhatToTry({ problem: p }: { readonly problem: Problem }) {
  const [ticks, setTicks] = useState(() => readTicks(p.id));
  // The list is written back whole, so ticks made on another device must be in hand first.
  useEffect(() => onOutsideChange((k) => k === tickKey(p.id), () => setTicks(readTicks(p.id))), [p.id]);
  const tick = (name: string) => {
    const next = ticks.includes(name) ? ticks.filter((x) => x !== name) : [...ticks, name];
    setTicks(next);
    try {
      localStorage.setItem(tickKey(p.id), JSON.stringify(next));
    } catch {
      // Not kept: the ticks last until the page is left.
    }
  };
  const all = [
    ...p.cases.map((c) => ({ name: c.name, why: c.why, steps: opsOf(c.input), gives: (i: number) => outAt(c.expected, i) })),
    ...p.invalid.map((v) => {
      const steps = opsOf(v.input);
      return { name: v.name, why: v.why, steps, gives: (i: number) => (i === steps.length - 1 ? `must be refused: ${v.error}` : null) };
    }),
  ];
  return (
    <div className="try">
      <p className="u-measure">
        Do each of these in your program. Your commands and wording can be different; the result must mean the same. Tick it when it does. {all.filter((x) => ticks.includes(x.name)).length} of {all.length} done.
      </p>
      <ul className="try__list">
        {all.map((x) => (
          <li key={x.name} className="try__one">
            <label className="try__name">
              <input type="checkbox" checked={ticks.includes(x.name)} onChange={() => tick(x.name)} />
              {x.name}
            </label>
            <ol className="try__steps">
              {x.steps.map((s, i) => (
                <li key={i}>
                  {s.verb} {s.args}
                  {x.gives(i) !== null && <span className="try__gives"> → {x.gives(i)}</span>}
                </li>
              ))}
            </ol>
            <p className="try__why u-measure">{x.why}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function OwnProgram({ problem, onEvent, headerEnd, ways }: { readonly problem: Problem; readonly onEvent?: (e: PracticeEvent) => void; readonly headerEnd?: ReactNode; /** The switch between the two ways to practise. */ readonly ways?: ReactNode }) {
  const [language, setLanguage] = useLanguagePreference();
  const entry = ENTRY[language];
  const starter = (): SourceFile[] => [{ name: entry, content: ownStarter(language, problem.source.title) }];
  // A place of its own: the auto-checked answer for this problem is another program.
  const drafts = useDraftFiles('lld-own', problem.id, language, starter);
  const [tab, setTab] = useState('terminal');
  const [start, setStart] = useState(0);
  const [reveal, setReveal] = useState(0);
  const [messages, setMessages] = useState<ReadonlyArray<CompilerMessage>>([]);
  const run = () => {
    setTab('terminal');
    setReveal((n) => n + 1);
    setStart((n) => n + 1);
  };
  useRegisterActions('lld', { busy: null, run });

  return (
    <PracticeBench
      language={language}
      files={drafts.files}
      onFilesChange={(f) => {
        drafts.update(f);
        setMessages([]);
        onEvent?.({ kind: 'edited' });
      }}
      onLanguageChange={(l) => {
        setMessages([]);
        setStart(0);
        setLanguage(l);
      }}
      onRun={run}
      headerEnd={headerEnd}
      draftSaved={drafts.saved}
      messages={messages}
      allowFiles
      fixedFiles={[entry]}
      newFile={newFile}
      notes={
        <details className="lpx__howrun">
          <summary>
            <span className="lpx__howrun-chev" aria-hidden="true">
              <Icon name="chevron" size={14} />
            </span>
            How your files are run
          </summary>
          <div className="lpx__howrun-body">
            <p>{language === 'java' ? 'All your files are compiled together and Main is started. A file may begin with a package line, such as package club.service;' : `All your files are used together and ${entry} is started.`}</p>
            <p>While a program waits for you, the time and random numbers it has already used stay the same. Press Run for new ones.</p>
          </div>
        </details>
      }
      onReset={() => {
        drafts.reset();
        setMessages([]);
        setStart(0);
      }}
      summary={null}
      panelOnRun
      foot={
        <>
          {ways}
          {/* Once the output is open it has this as a tab of its own, and the keyboard goes there. */}
          {reveal === 0 && (
            <button
              type="button"
              className="lpways__try"
              onClick={() => {
                setTab('try');
                setReveal(1);
                requestAnimationFrame(() => document.querySelector<HTMLElement>('.ptest__tab[data-tab="try"]')?.focus());
              }}
            >
              What to try
            </button>
          )}
        </>
      }
      noConsole
      panelLabel="Output"
      panelStatus=""
      tab={tab}
      onTab={setTab}
      reveal={reveal}
      label="Your program"
      tabs={[
        {
          id: 'terminal',
          label: 'Terminal',
          tall: 48,
          keep: true,
          render: () => (
            <div className="own__term">
              <Terminal key={language} language={language} files={drafts.files} start={start} onMessages={setMessages} idle={<p>Press Run. Your program starts here and waits for you to type.</p>} />
            </div>
          ),
        },
        { id: 'try', label: 'What to try', tall: 48, render: () => <WhatToTry problem={problem} /> },
      ]}
      consoleLines={[]}
      onClearConsole={() => undefined}
    />
  );
}
