// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, renderHook, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { syntaxDiagnostics } from './javascript.js';
import { draftKey, readDraft, useDraftFiles } from './drafts.js';
import { IdeWorkspace } from './IdeWorkspace.js';
import { LANGUAGES } from './languages.js';
import type { CompilerMessage, SourceFile } from './runners/types.js';

function Host({ initial, messages = [] }: { initial: SourceFile[]; messages?: CompilerMessage[] }) {
  const [files, setFiles] = useState<SourceFile[]>(initial);
  return (
    <>
      <IdeWorkspace files={files} onFilesChange={setFiles} language="javascript" label="Your solution" messages={messages} actions={null} allowFiles fixedFiles={['main.js']} newFile={(n) => `// ${n}\n`} />
      <output data-testid="names">{files.map((f) => f.name).join(',')}</output>
    </>
  );
}

describe('the IDE shell', () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('names every language, and says why the unavailable ones cannot be picked', () => {
    render(<IdeWorkspace files={[{ name: 'main.js', content: '' }]} onFilesChange={() => undefined} language="javascript" onLanguageChange={() => undefined} label="Code" actions={null} />);
    const picker = screen.getByLabelText('Language');
    // Every available language is an option in the picker; an unavailable one is not, and is listed with its reason.
    const names = within(picker).getAllByRole('option').map((o) => o.textContent);
    expect(names).toEqual(LANGUAGES.filter((l) => l.available).map((l) => l.label));
    const unavailable = LANGUAGES.filter((x) => !x.available);
    if (unavailable.length === 0) expect(screen.queryByRole('list', { name: 'Languages not available here yet' })).toBeNull();
    else {
      const list = screen.getByRole('list', { name: 'Languages not available here yet' });
      for (const l of unavailable) expect(list).toHaveTextContent(`${l.label}: not available yet — ${l.unavailableReason ?? ''}`);
    }
    expect(LANGUAGES.find((l) => l.id === 'java')).toMatchObject({ label: 'Java', available: true });
    expect(picker).toHaveValue('javascript');
  });

  it('adds a file only with a valid, new name, and removes one only after confirming', () => {
    render(<Host initial={[{ name: 'main.js', content: 'function solve() {}' }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'New file' }));
    const input = screen.getByLabelText('New file name');
    fireEvent.change(input, { target: { value: 'main.js' } });
    expect(screen.getByText('There is already a file named main.js.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add file' })).toBeDisabled();
    fireEvent.change(input, { target: { value: 'shape.txt' } });
    expect(screen.getByText('A JavaScript file ends in .js.')).toBeInTheDocument();
    fireEvent.change(input, { target: { value: 'Shape.js' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add file' }));
    expect(screen.getByTestId('names')).toHaveTextContent('main.js,Shape.js');
    expect(screen.getByRole('tab', { name: 'Shape.js' })).toHaveAttribute('aria-selected', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Remove file…' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(screen.getByTestId('names')).toHaveTextContent('main.js,Shape.js');
    fireEvent.click(screen.getByRole('button', { name: 'Remove file…' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove Shape.js and its code' }));
    expect(screen.getByTestId('names')).toHaveTextContent('main.js');
    // The entry file cannot be removed.
    expect(screen.queryByRole('button', { name: 'Remove file…' })).toBeNull();
  });

  it('lists compiler messages, counts them on the tab, and a message opens its file', () => {
    const messages: CompilerMessage[] = [{ file: 'Shape.js', line: 2, column: 3, severity: 'error', message: 'expected ;' }];
    render(<Host initial={[{ name: 'main.js', content: '' }, { name: 'Shape.js', content: 'class Shape {\n  x\n}' }]} messages={messages} />);
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['main.js', 'Shape.js — 1 error']);
    expect(screen.getByRole('tab', { name: 'main.js' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(screen.getByRole('button', { name: /Shape\.js:2:3 — error: expected ;/ }));
    expect(screen.getByRole('tab', { name: /Shape\.js/ })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('drafts', () => {
  afterEach(() => localStorage.clear());

  it('keeps files per problem and language, and reset returns to the starter', () => {
    const starter = () => [{ name: 'main.js', content: 'starter' }];
    const { result } = renderHook(() => useDraftFiles('dsa', 'two-sum', 'javascript', starter));
    expect(result.current.files[0]?.content).toBe('starter');
    act(() => result.current.update([{ name: 'main.js', content: 'mine' }]));
    expect(readDraft(draftKey('dsa', 'two-sum', 'javascript'))?.[0]?.content).toBe('mine');
    expect(readDraft(draftKey('dsa', 'two-sum', 'cpp'))).toBeNull();
    act(() => result.current.reset());
    expect(result.current.files[0]?.content).toBe('starter');
    expect(readDraft(draftKey('dsa', 'two-sum', 'javascript'))).toBeNull();
  });

  it('ignores a stored draft it cannot read, and uses the starter', () => {
    localStorage.setItem(draftKey('dsa', 'x', 'javascript'), '{not json');
    const { result } = renderHook(() => useDraftFiles('dsa', 'x', 'javascript', () => [{ name: 'main.js', content: 's' }]));
    expect(result.current.files[0]?.content).toBe('s');
  });
});

describe('live JavaScript errors', () => {
  it('come from the same parser the judge uses, at the right place', () => {
    const src = 'function solve(a) {\n  return a +;\n}';
    const d = syntaxDiagnostics(src);
    expect(d).toHaveLength(1);
    expect(d[0]?.message).toMatch(/line 2/);
    expect(src.slice(0, d[0]?.from).split('\n').length).toBe(2);
    expect(syntaxDiagnostics('function solve(a) { return a; }')).toEqual([]);
  });
});
