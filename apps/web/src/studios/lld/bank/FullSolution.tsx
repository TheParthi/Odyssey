import { typeLine } from '@odyssey/engine-lld';
import { Button, Select, StateMessage } from '@odyssey/ui';
import { useEffect, useMemo, useState } from 'react';
import { useLanguagePreference } from '../../../ide/languagePreference.js';
import { LANGUAGES } from '../../../ide/languages.js';
import { tokenize } from '../../../sim/highlight.js';
import type { Problem } from './LldBankView.js';
import { Terminal } from './practice/Terminal.js';
import { jobOf, loadSolution, type Solution } from './solutionFiles.js';

/** The whole solution as it would be handed in: every class in its own file, and a terminal to run it. */
export function FullSolution({ problem: p }: { readonly problem: Problem }) {
  const [preferred] = useLanguagePreference();
  // Its own choice: reading the solution in Python must not switch the learner's editor.
  const [language, setLanguage] = useState(preferred);
  const [found, setFound] = useState<{ readonly key: string; readonly solution: Solution | null } | null>(null);
  const [open, setOpen] = useState('');
  const [copied, setCopied] = useState(false);
  const [send, setSend] = useState<{ n: number; lines: ReadonlyArray<string> }>({ n: 0, lines: [] });
  const [tries, setTries] = useState(0);
  const key = `${p.id}:${language}`;
  useEffect(() => {
    let on = true;
    void loadSolution(p, language)
      .catch(() => null)
      .then((solution) => {
        if (on) setFound({ key, solution });
      });
    return () => {
      on = false;
    };
  }, [p, language, key, tries]);

  const solution = found?.key === key ? found.solution : undefined;
  const file = solution?.files.find((f) => f.name === open) ?? solution?.files[0];
  const name = LANGUAGES.find((l) => l.id === language)?.label ?? language;
  const lines = useMemo(() => (file === undefined ? [] : file.content.trimEnd().split('\n').map((l) => tokenize(l, language))), [file, language]);

  return (
    <div className="full">
      <div>
        <Select
          label="Solution language"
          value={language}
          options={LANGUAGES.filter((l) => l.available).map((l) => ({ value: l.id, label: l.label }))}
          onChange={(l) => {
            setSend({ n: 0, lines: [] });
            setLanguage(l);
          }}
        />
      </div>
      {solution === undefined && <StateMessage kind="loading" heading="Opening the solution…" />}
      {solution === null && (
        <StateMessage kind="fault" heading="The solution could not be opened." next="Check that the site is still running, then try again.">
          <Button onClick={() => setTries((n) => n + 1)}>Try again</Button>
        </StateMessage>
      )}
      {solution !== undefined && solution !== null && file !== undefined && (
        <>
          <p className="u-measure">
            {solution.files.length > 2 ? `${String(solution.files.length)} files, one class in each. Start with Main.java. Your solution may use other classes and other names.` : 'The classes share one file here. You may split yours into more.'}
            {!solution.runs && ` The ${name} version has no main: choose Java or Python to run the solution in the terminal.`}
          </p>
          {solution.files.length > 1 && (
            <ul className="full__files" aria-label="Files of the solution">
              {solution.files.map((f) => (
                <li key={f.name}>
                  <button type="button" className="full__file" aria-pressed={f === file} onClick={() => setOpen(f.name)}>
                    {f.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {solution.runs && <p className="full__job u-measure">{jobOf(file, p)}</p>}
          <div className="full__box">
            <div className="full__bar">
              <span>{file.name}</span>
              <Button
                variant="quiet"
                onClick={() => {
                  void navigator.clipboard?.writeText(file.content).then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  });
                }}
              >
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <pre className="full__code" tabIndex={0} role="region" aria-label={`${file.name}, solution code`}>
              {lines.map((l, i) => (
                <span key={i}>
                  {l.map((t, k) => (
                    <span key={k} data-tok={t.kind}>
                      {t.text}
                    </span>
                  ))}
                  {'\n'}
                </span>
              ))}
            </pre>
          </div>
          {solution.runs && (
            <>
              <h4 className="lprob__h4">Run this solution</h4>
              <div className="full__play" role="group" aria-label="Type an example for me">
                <span className="lprob__label">Type an example for me:</span>
                {p.cases
                  .filter((c) => c.kind !== 'edge')
                  .slice(0, 4)
                  .map((c) => (
                    <Button key={c.name} variant="quiet" onClick={() => setSend((s) => ({ n: s.n + 1, lines: (c.input as ReadonlyArray<unknown>).map(typeLine) }))}>
                      {c.name}
                    </Button>
                  ))}
              </div>
              <Terminal key={key} language={language} files={solution.files} start={0} send={send} label="Solution terminal" idle={<p>Press Start, then type a command and press Enter. Type help to see the commands.</p>} />
            </>
          )}
        </>
      )}
    </div>
  );
}
