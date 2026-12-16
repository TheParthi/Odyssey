// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Credits } from './Credits.js';
import { RUNTIMES, SOURCES, creditsRoute, isCreditId } from './creditSources.js';
// `?raw` rather than node:fs, as the content tests do, so this typechecks with the browser's
// types. These are the installed manifests: the page's versions and licences are checked against
// them, so a dependency bump that leaves the Credits page stale fails here.
import clangPkg from '../../../../node_modules/@yowasp/clang/package.json?raw';
import pyodidePkg from '../../../../node_modules/pyodide/package.json?raw';
import pglitePkg from '../../../../node_modules/@electric-sql/pglite/package.json?raw';
import cmPkg from '../../../../node_modules/@codemirror/state/package.json?raw';
import acornPkg from '../../../../node_modules/acorn/package.json?raw';
import wasiPkg from '../../../../node_modules/@bjorn3/browser_wasi_shim/package.json?raw';
import fmtPkg from '../../../../node_modules/@wasm-fmt/clang-format/package.json?raw';
import reactPkg from '../../../../node_modules/react/package.json?raw';
import fontPkg from '../../../../node_modules/@fontsource-variable/ibm-plex-sans/package.json?raw';
import threePkg from '../../../../node_modules/three/package.json?raw';

const MANIFESTS: Readonly<Record<string, string>> = {
  '@yowasp/clang': clangPkg,
  pyodide: pyodidePkg,
  '@electric-sql/pglite': pglitePkg,
  '@codemirror/state': cmPkg,
  acorn: acornPkg,
  '@bjorn3/browser_wasi_shim': wasiPkg,
  '@wasm-fmt/clang-format': fmtPkg,
  react: reactPkg,
  '@fontsource-variable/ibm-plex-sans': fontPkg,
  three: threePkg,
};

/**
 * The Credits page is where the source credit went when the lists stopped printing a brand name
 * on every row (owner, 2026-12-11). That makes it load-bearing: if it quietly goes stale or an
 * anchor is renamed, a problem page's one credit line points at nothing and the credit is gone
 * rather than moved.
 *
 * So this file checks the three ways it can lie:
 *   1. a licence or version that does not match the package actually installed;
 *   2. an anchor a problem page links to that the page does not render;
 *   3. a source that used to be named on a row and is now named nowhere.
 */

const pkg = (name: string): { version: string; license?: string } => {
  const raw = MANIFESTS[name];
  if (raw === undefined) throw new Error(`no manifest imported for ${name} — add it to MANIFESTS`);
  return JSON.parse(raw) as { version: string; license?: string };
};

describe('the Credits page', () => {
  // No global cleanup is configured in this project, so each render is torn down here; without it
  // the second render's assertions would be answered by the first render's DOM.
  afterEach(cleanup);

  it('states the version that is actually installed, for every runtime pinned to a package', () => {
    for (const r of RUNTIMES) {
      if (r.pkg === undefined) continue;
      expect(r.version, r.id).toBe(pkg(r.pkg).version);
      expect(Object.keys(MANIFESTS), r.id).toContain(r.pkg);
    }
  });

  it('names the licence the installed package states, for every runtime pinned to a package', () => {
    for (const r of RUNTIMES) {
      if (r.pkg === undefined) continue;
      const stated = pkg(r.pkg).license;
      expect(stated, r.id).toBeDefined();
      expect(r.licence, `${r.id} must quote ${String(stated)}`).toContain(stated ?? '');
    }
  });

  it('gives every entry a stable anchor, a licence sentence, a link and the file the fact came from', () => {
    const ids = [...SOURCES, ...RUNTIMES].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of [...SOURCES, ...RUNTIMES]) {
      expect(isCreditId(e.id), e.id).toBe(true);
      expect(e.licence.length, e.id).toBeGreaterThan(10);
      expect(e.used.length, e.id).toBeGreaterThan(40);
      expect(e.evidence.length, e.id).toBeGreaterThan(5);
      expect(e.links.length, e.id).toBeGreaterThan(0);
      for (const l of e.links) expect(l.url, e.id).toMatch(/^https:\/\//);
    }
    expect(creditsRoute('dsa-checklist')).toBe('#/credits/dsa-checklist');
    expect(creditsRoute()).toBe('#/credits');
    expect(isCreditId('not-a-section')).toBe(false);
  });

  /**
   * The assertions the practice lists used to carry. Each name below was printed on a row, a
   * filter or a problem line before 2026-12-11; the credit is moved, so each must appear here —
   * with what was used and a working link — and these are the same claims, in their new home.
   */
  it('still names every source the rows used to name, with its link', () => {
    render(<Credits anchor={null} />);
    const text = document.body.textContent ?? '';
    for (const name of ['TakeUForward', "Striver's A2Z DSA Sheet by takeUforward", 'LeetCode', 'doocs/leetcode', 'The System Design Primer', 'awesome-low-level-design']) {
      expect(text, name).toContain(name);
    }
    expect(screen.getByRole('link', { name: /The live sheet/ })).toHaveAttribute(
      'href',
      'https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet',
    );
    expect(screen.getByRole('link', { name: /CC BY-SA 4.0/ })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by-sa/4.0/');
    // The DSA sheet's credit, which used to be printed in full on the sheet screen.
    expect(text).toContain("Problem statements are Odyssey's own.");
    // Every runtime the learner's device runs, with its licence.
    for (const name of ['TeaVM', 'Clang', 'Pyodide', 'PGlite', 'CodeMirror', 'Acorn']) expect(text, name).toContain(name);
    for (const licence of ['Apache-2.0', 'MPL-2.0', 'MIT', 'ISC', 'OFL-1.1']) expect(text, licence).toContain(licence);
  });

  it('marks the section a problem page asked for, and renders every anchor it can be sent', () => {
    render(<Credits anchor="a2z-sheet" />);
    const asked = document.getElementById('a2z-sheet');
    expect(asked).not.toBeNull();
    expect(asked?.dataset.asked).toBe('true');
    expect(screen.getByText(/the section you asked for/)).toBeVisible();
    for (const e of [...SOURCES, ...RUNTIMES]) expect(document.getElementById(e.id), e.id).not.toBeNull();
  });

  it('ignores an anchor that is not a section rather than marking nothing visibly', () => {
    render(<Credits anchor="nonsense" />);
    expect(screen.queryByText(/the section you asked for/)).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: 'Credits' })).toBeVisible();
  });
});
