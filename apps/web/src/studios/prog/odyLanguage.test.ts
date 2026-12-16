// @vitest-environment jsdom
import { EditorState } from '@codemirror/state';
import { ensureSyntaxTree } from '@codemirror/language';
import { describe, expect, it } from 'vitest';
import { odySupport } from './odyLanguage.js';

describe('Ody editor support', () => {
  it('parses a program with strings, comments, keywords and built-ins without throwing', () => {
    const doc = ['# a comment', 'name = "Ada \\"L\\""', "print('hi ' + name)", 'def f(n):', '    return n * 2', 'while True:', '    break'].join('\n');
    const state = EditorState.create({ doc, extensions: [odySupport()] });
    const tree = ensureSyntaxTree(state, state.doc.length, 5000);
    expect(tree).not.toBeNull();
    expect(tree?.length).toBe(doc.length);
  });
});
