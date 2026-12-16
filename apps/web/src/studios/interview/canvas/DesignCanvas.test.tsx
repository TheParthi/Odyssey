// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { check, INTERVIEW_TARGETS, sdInterview, validateDesign } from '@odyssey/engine-sysdesign';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DesignCanvas } from './DesignCanvas.js';
import { addComponent, addLink, emptyDesign, removeComponent, starterDesign, updateComponent } from './edit.js';
import { runFailure } from './FailureLab.js';
import { layerDesign } from './layout.js';
import { parseSaved, storageKey } from './store.js';

const prompt = (id: string) => {
  const p = sdInterview.INTERVIEW.find((x) => x.id === id);
  const t = INTERVIEW_TARGETS[id];
  if (p === undefined || t === undefined) throw new Error(`no prompt ${id}`);
  return { p, t };
};

const mount = (id: string) => {
  const { p, t } = prompt(id);
  const r = render(<DesignCanvas promptId={id} starter={p.architecture} brief={t} />);
  fireEvent.click(screen.getByText('All the numbers and settings'));
  return r;
};
/** The page opens on an empty board; these checks are about the finished design. */
const mountFinished = (id: string) => {
  const r = mount(id);
  fireEvent.click(screen.getByRole('button', { name: 'Show a finished design' }));
  return r;
};

const verdictItems = () => within(screen.getByRole('list', { name: 'Verdicts' })).getAllByRole('listitem').filter((li) => li.classList.contains('sdc-verdict'));

describe('the Build your own design canvas', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => cleanup());

  it('builder edits keep a design valid: add with a caller, rename carries links, remove drops links', () => {
    const { p, t } = prompt('sdi-01');
    let d = emptyDesign(p.architecture, t.targets.peakRps);
    expect(d.components).toHaveLength(1);
    expect(d.entry).toBe(p.architecture.entry);
    const r = addComponent(d, { kind: 'service', label: 'API', from: d.entry });
    d = r.design;
    expect(validateDesign(d).ok).toBe(true);
    expect(d.links).toEqual([{ from: d.entry, to: r.id }]);
    d = updateComponent(d, r.id, { id: 'api2' });
    expect(d.links[0]?.to).toBe('api2');
    d = removeComponent(d, 'api2');
    expect(d.links).toHaveLength(0);
  });

  it('validation flags an orphan, a share out of range and a bad replica count, by field', () => {
    const { p, t } = prompt('sdi-01');
    let d = addComponent(emptyDesign(p.architecture, t.targets.peakRps), { kind: 'cache', label: 'Lonely' }).design;
    let v = validateDesign(d);
    expect(v.problems.some((x) => x.code === 'unreached' && x.component === 'lonely')).toBe(true);
    d = addLink(d, { from: d.entry, to: 'lonely', share: 1.5, async: false });
    d = updateComponent(d, 'lonely', { replicas: 0 });
    v = validateDesign(d);
    expect(v.ok).toBe(false);
    expect(v.problems.find((x) => x.code === 'bad-share')?.field).toBe('links[0].share');
    expect(v.problems.find((x) => x.code === 'bad-replicas')?.field).toBe('replicas');
  });

  it('shows a validation message beside the field and blocks the check until it is fixed', () => {
    mountFinished('sdi-01');
    const replicas = document.querySelector<HTMLInputElement>('input[name="replicas-app"]');
    if (replicas === null) throw new Error('no replicas field');
    fireEvent.change(replicas, { target: { value: '0' } });
    expect(replicas).toHaveAttribute('aria-invalid', 'true');
    const msgId = replicas.getAttribute('aria-describedby') ?? '';
    expect(document.getElementById(msgId.split(' ')[0] ?? '')).toHaveTextContent('Redirect service has 0 replicas');
    expect(screen.getByText('The model cannot check this design yet.')).toBeInTheDocument();
    fireEvent.change(replicas, { target: { value: '16' } });
    expect(screen.queryByText('The model cannot check this design yet.')).not.toBeInTheDocument();
  });

  for (const id of ['sdi-01', 'sdi-06']) {
    it(`${id}: the starter's verdict rows are check()'s own output, in order`, () => {
      const { p, t } = prompt(id);
      const expected = check(starterDesign(p.architecture, t.targets.peakRps), t.targets).verdicts;
      mountFinished(id);
      const items = verdictItems();
      expect(items).toHaveLength(expected.length);
      items.forEach((li, i) => {
        const v = expected[i];
        if (v === undefined) throw new Error('missing verdict');
        expect(li).toHaveAttribute('data-status', v.status);
        expect(li).toHaveAttribute('data-target', v.target);
        expect(li).toHaveTextContent(v.says);
      });
    });
  }

  it('breaking a target names the component; the change is saved and restored; reset goes back', () => {
    mountFinished('sdi-01');
    const replicas = document.querySelector<HTMLInputElement>('input[name="replicas-app"]');
    if (replicas === null) throw new Error('no replicas field');
    fireEvent.change(replicas, { target: { value: '1' } });
    const cap = verdictItems().find((li) => li.getAttribute('data-target') === 'capacity');
    expect(cap).toHaveAttribute('data-status', 'not-met');
    expect(cap).toHaveTextContent('Component: Redirect service');
    const raw = localStorage.getItem(storageKey('sdi-01'));
    expect(parseSaved(raw ?? '')?.design.components.find((c) => c.id === 'app')?.replicas).toBe(1);
    cleanup();
    mount('sdi-01');
    expect(document.querySelector<HTMLInputElement>('input[name="replicas-app"]')?.value).toBe('1');
    fireEvent.click(screen.getByRole('button', { name: 'Show a finished design' }));
    expect(document.querySelector<HTMLInputElement>('input[name="replicas-app"]')?.value).toBe('16');
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(document.querySelector<HTMLInputElement>('input[name="replicas-app"]')?.value).toBe('1');
  });

  it('an unreadable saved design falls back to the starter and says so', () => {
    localStorage.setItem(storageKey('sdi-01'), '{"v":1,"start":"starter","design":{"oops":true}}');
    mount('sdi-01');
    expect(screen.getByText(/could not be read/)).toBeInTheDocument();
    expect(document.querySelector<HTMLInputElement>('input[name="replicas-app"]')?.value).toBe('16');
  });

  it('the empty design is the entry only, and the assumptions are one click away', () => {
    mount('sdi-01');
    expect(document.querySelectorAll('.sdc-card')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Show a finished design' }));
    expect(document.querySelectorAll('.sdc-card').length).toBeGreaterThan(1);
    fireEvent.click(screen.getByRole('button', { name: 'Clear the board' }));
    expect(document.querySelectorAll('.sdc-card')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /Show the assumptions/ }));
    expect(screen.getByRole('region', { name: 'Assumptions behind every modelled figure' })).toBeInTheDocument();
  });

  it('the failure lab re-checks with the failure, and a surge raises the checked peak', () => {
    const { p, t } = prompt('sdi-01');
    const d = starterDesign(p.architecture, t.targets.peakRps);
    const down = runFailure(d, t.targets, { kind: 'down', component: 'db' });
    expect(down.result.verdicts.find((v) => v.target === 'availability')?.status).toBe('not-met');
    const surge = runFailure(d, t.targets, { kind: 'surge', factor: 3 });
    expect(surge.result).toEqual(check(d, t.targets, { peakScale: 3 }));
    mountFinished('sdi-01');
    fireEvent.click(screen.getByRole('button', { name: 'Run this failure' }));
    expect(screen.getByText(/What if:/)).toBeInTheDocument();
  });

  it('a cache hit rate that disagrees with its link share is noted beside the share field', () => {
    mountFinished('sdi-01');
    const hit = document.querySelector<HTMLInputElement>('input[name="hit-cache"]');
    if (hit === null) throw new Error('no hit rate field');
    fireEvent.change(hit, { target: { value: '0.5' } });
    const share = document.querySelector<HTMLInputElement>('input[name="share-cache-db"]');
    const msgId = (share?.getAttribute('aria-describedby') ?? '').split(' ')[0] ?? '';
    expect(document.getElementById(msgId)).toHaveTextContent('set it to 1 − hit rate');
  });

  it('lays out every component, reached ones by depth from the entry', () => {
    const { p } = prompt('sdi-01');
    const l = layerDesign(p.architecture);
    expect(l.layers.map((x) => [...x])).toEqual([['client'], ['lb'], ['app'], ['cache'], ['db']]);
    expect(l.unreached).toEqual([]);
  });
});
