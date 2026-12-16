import type { CallStackView, DataPanel, Viz } from '@odyssey/engine-dsa/algo';
import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import './VizView.css';

/**
 * One renderer per visualizer family (brief §7). They share nothing but this switch: an array
 * scan, a pointer chain, a call tree and a distance table are different pictures, and drawing
 * them all as "boxes with labels" is the single generic visualizer the brief rules out.
 *
 * Every renderer draws the step's state and nothing else. Positions on screen are derived
 * here from the structure — the engine reports none. Array pictures move between two recorded
 * steps (owner, 2026-12-13): the window slides and the pointers glide from where they were to where
 * they are. Only the movement is added; no value or position between the two is claimed.
 */
export function VizView({ viz }: { viz: Viz }) {
  switch (viz.kind) {
    case 'array':
      return <ArrayViz viz={viz} />;
    case 'hash':
      return <HashViz viz={viz} />;
    case 'list':
      return <ListViz viz={viz} />;
    case 'tree':
      return <TreeViz viz={viz} />;
    case 'graph':
      return <GraphViz viz={viz} />;
    case 'grid':
      return <GridViz viz={viz} />;
    case 'stack':
      return <StackViz viz={viz} />;
    case 'calls':
      return <CallsViz viz={viz} />;
    case 'bits':
      return <BitsViz viz={viz} />;
    case 'heap':
      return <HeapViz viz={viz} />;
    case 'dsu':
      return <DsuViz viz={viz} />;
    case 'trie':
      return <TrieViz viz={viz} />;
    case 'segtree':
      return <SegViz viz={viz} />;
    case 'sieve':
      return <SieveViz viz={viz} />;
    case 'text':
      return <TextViz viz={viz} />;
    case 'intervals':
      return <IntervalsViz viz={viz} />;
    case 'data':
      return <DataViz viz={viz} />;
  }
}

type Of<K extends Viz['kind']> = Extract<Viz, { kind: K }>;

function inRange(i: number, r: readonly [number, number] | null): boolean {
  return r !== null && i >= r[0] && i <= r[1];
}

/* ------------------------------------------------------------------ cells */

interface Box {
  x: number;
  w: number;
}
interface Geometry {
  window: Box | null;
  best: Box | null;
  pointers: Array<{ name: string; x: number; y: number }>;
  /** Midpoint between the two cells being looked at, for the comparison bubble. */
  versus: number | null;
}
const NO_GEOMETRY: Geometry = { window: null, best: null, pointers: [], versus: null };

function Cells({
  values,
  marks,
  highlight,
  range,
  best,
  settled,
  caption,
  under,
  compare,
}: {
  /** Set when two lit cells mean the code is comparing them (a reference run), not that they changed. */
  compare?: boolean;
  /** A second line under each index. */
  under?: ReadonlyArray<string>;
  values: ReadonlyArray<number | string>;
  marks: Readonly<Record<string, number>>;
  highlight: ReadonlyArray<number>;
  range?: readonly [number, number] | null;
  best?: readonly [number, number] | null;
  settled?: ReadonlyArray<number>;
  caption: string;
}) {
  const byIndex = new Map<number, string[]>();
  for (const [name, i] of Object.entries(marks)) byIndex.set(i, [...(byIndex.get(i) ?? []), name]);

  const track = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<Geometry>(NO_GEOMETRY);
  const measure = () => {
    const cells = track.current?.querySelectorAll<HTMLElement>('.viz-cell');
    if (cells === undefined) return;
    const span = (r: readonly [number, number] | null | undefined): Box | null => {
      const from = r ? cells[r[0]] : undefined;
      const to = r ? cells[r[1]] : undefined;
      return from && to && r && r[0] <= r[1] ? { x: from.offsetLeft, w: to.offsetLeft + to.offsetWidth - from.offsetLeft } : null;
    };
    const pointers = Object.entries(marks).flatMap(([name, i]) => {
      const cell = cells[i];
      const slot = cell?.querySelector<HTMLElement>('.viz-cell__marks');
      if (!cell || !slot) return [];
      // Two pointers on one cell stack, so neither hides the other.
      const level = (byIndex.get(i) ?? []).indexOf(name);
      return [{ name, x: cell.offsetLeft + cell.offsetWidth / 2, y: slot.offsetTop + level * slot.offsetHeight }];
    });
    const [h1, h2] = highlight;
    const c1 = h1 === undefined ? undefined : cells[h1];
    const c2 = h2 === undefined ? undefined : cells[h2];
    const versus = highlight.length === 2 && c1 && c2 ? (c1.offsetLeft + c1.offsetWidth / 2 + c2.offsetLeft + c2.offsetWidth / 2) / 2 : null;
    const next: Geometry = { window: span(range), best: span(best), pointers, versus };
    setGeo((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  };
  useLayoutEffect(() => {
    measure();
    if (typeof ResizeObserver === 'undefined' || track.current === null) return;
    const watch = new ResizeObserver(measure);
    watch.observe(track.current);
    return () => watch.disconnect();
  });
  const stacked = Math.max(1, ...[...byIndex.values()].map((names) => names.length));

  // Bars stand as tall as their value. Negative numbers measure from the smallest one, so the
  // order of the heights is still the order of the values; the number itself is printed on each.
  // A learner's own values arrive as printed text: plain whole or decimal numbers are sized too.
  const asNumber = (v: number | string) => (typeof v === 'number' ? v : /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : Number.NaN);
  const parsed = values.map(asNumber);
  const numbers = parsed.length > 0 && parsed.every((n) => Number.isFinite(n)) ? parsed : null;
  const floor = numbers === null ? 0 : Math.min(0, ...numbers);
  const span = numbers === null ? 1 : Math.max(1, Math.max(...numbers) - floor);

  // Two values that changed places slide into each other's spot, one over and one under.
  const before = useRef(values);
  useLayoutEffect(() => {
    const old = before.current;
    before.current = values;
    if (old === values || old.length !== values.length) return;
    const moved = values.flatMap((v, i) => (v === old[i] ? [] : [i]));
    const [i, j] = moved;
    if (moved.length !== 2 || i === undefined || j === undefined || values[i] !== old[j] || values[j] !== old[i]) return;
    const cells = track.current?.querySelectorAll<HTMLElement>('.viz-cell');
    const a = cells?.[i];
    const b = cells?.[j];
    if (!a || !b || typeof a.animate !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const slide = (cell: HTMLElement, from: number, lift: number) =>
      cell.querySelector('.viz-cell__col')?.animate?.(
        // No final keyframe: the block lands on its own resting place (it may still be lifted).
        [{ transform: `translateX(${String(from)}px)` }, { transform: `translate(${String(from / 2)}px, ${String(lift)}px) scale(${lift < 0 ? '1.06' : '0.9'})`, offset: 0.5 }],
        { duration: 700, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' },
      );
    slide(a, b.offsetLeft - a.offsetLeft, -56);
    slide(b, a.offsetLeft - b.offsetLeft, 0);
  }, [values]);

  // The question being asked of the two lit values, left one first.
  const pair = compare === true && numbers !== null && highlight.length === 2 ? [...highlight].sort((m, n) => m - n).map((k) => numbers[k] ?? 0) : null;
  const versusText = pair === null ? null : `${String(pair[0])} ${(pair[0] ?? 0) > (pair[1] ?? 0) ? '>' : (pair[0] ?? 0) < (pair[1] ?? 0) ? '<' : '='} ${String(pair[1])}`;

  return (
    <figure className="viz-cells" data-bars={numbers !== null || undefined}>
      <figcaption className="u-visually-hidden">{caption}</figcaption>
      <div className="viz-cells__track" ref={track}>
        <ol className="viz-cells__row">
          {values.map((v, i) => (
            <li
              key={i}
              className="viz-cell"
              style={{ '--viz-i': String(i) } as CSSProperties}
              data-hot={highlight.includes(i) || undefined}
              data-range={inRange(i, range ?? null) || undefined}
              data-outside={(range != null && !inRange(i, range)) || undefined}
              data-best={inRange(i, best ?? null) || undefined}
              data-settled={settled?.includes(i) || undefined}
            >
              <span className="viz-cell__col" style={numbers === null ? undefined : ({ '--viz-h': String(((numbers[i] ?? 0) - floor) / span) } as CSSProperties)}>
                {/* Keyed by the value, so a value that changes arrives rather than blinks. */}
                <span key={v} className="viz-cell__value">{v}</span>
                <span className="viz-cell__bar" aria-hidden="true" />
              </span>
              <span className="viz-cell__index">{i}</span>
              {under !== undefined && <span className="viz-cell__index">{under[i]}</span>}
              <span className="viz-cell__marks" style={{ height: `calc(var(--s-4) * ${String(stacked)})` }}>
                {(byIndex.get(i) ?? []).join(' ')}
              </span>
            </li>
          ))}
        </ol>
        {versusText !== null && geo.versus !== null && (
          <span className="viz-versus" aria-hidden="true" style={{ transform: `translateX(${String(geo.versus)}px) translateX(-50%)` }}>
            <span key={versusText} className="viz-versus__text">{versusText}</span>
          </span>
        )}
        {geo.window && <span className="viz-window" aria-hidden="true" style={{ transform: `translateX(${String(geo.window.x)}px)`, width: geo.window.w }} />}
        {geo.best && <span className="viz-best" aria-hidden="true" style={{ transform: `translateX(${String(geo.best.x)}px)`, width: geo.best.w }} />}
        {geo.pointers.map((p) => (
          <span key={p.name} className="viz-pointer" aria-hidden="true" style={{ transform: `translate(${String(p.x)}px, ${String(p.y)}px) translateX(-50%)` }}>
            {p.name}
          </span>
        ))}
      </div>
    </figure>
  );
}

function Legend({ items }: { items: ReadonlyArray<readonly [string, string]> }) {
  return (
    <ul className="viz-legend">
      {items.map(([tone, text]) => (
        <li key={tone} className="viz-legend__item" data-tone={tone}>
          {text}
        </li>
      ))}
    </ul>
  );
}

function ArrayViz({ viz }: { viz: Of<'array'> }) {
  const legend: Array<readonly [string, string]> = [['hot', 'touched this step']];
  if (viz.range !== null) legend.push(['range', 'current window']);
  if (viz.best !== null) legend.push(['best', 'best so far']);
  if (viz.settled.length > 0) legend.push(['settled', 'in final place']);
  return (
    <div className="viz">
      <Cells caption={`Array of ${String(viz.values.length)} values`} {...viz} compare />
      <Legend items={legend} />
    </div>
  );
}

function HashViz({ viz }: { viz: Of<'hash'> }) {
  // The fallback picture of a learner's own step: the page already lists every variable under
  // the picture, and the values drawn here are not the problem's input.
  if (viz.title === 'Your variables')
    return viz.values.length === 0 ? null : (
      <div className="viz">
        <Cells caption="An array your code holds" values={viz.values} marks={viz.marks} highlight={viz.highlight} />
      </div>
    );
  return (
    <div className="viz viz--split">
      <Cells caption={viz.caption ?? 'The input array'} values={viz.values} marks={viz.marks} highlight={viz.highlight} />
      <table className="viz-table">
        <caption className="viz-table__cap">{viz.title ?? 'Map: value → first index seen'}</caption>
        <thead>
          <tr>
            <th scope="col">key</th>
            <th scope="col">value</th>
          </tr>
        </thead>
        <tbody>
          {viz.table.length === 0 ? (
            <tr>
              <td colSpan={2} className="viz-table__empty">
                empty
              </td>
            </tr>
          ) : (
            viz.table.map((row) => (
              <tr key={row.key} data-hot={row.key === viz.hot || undefined} data-found={row.key === viz.hot && viz.found === true ? true : undefined}>
                <td>{row.key}</td>
                <td>{row.value}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      {viz.hot !== null && (
        <p className="viz-note" data-tone={viz.found === true ? 'yes' : viz.found === false ? 'no' : undefined}>
          {viz.found === null ? `Writing key ${viz.hot}` : viz.found ? `Lookup ${viz.hot}: found` : `Lookup ${viz.hot}: not in the map`}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ pointers */

function ListViz({ viz }: { viz: Of<'list'> }) {
  // Every node keeps one position (its id) from step to step, so a change shows up as an arrow
  // changing in place rather than as boxes moving. A node is drawn detached only when nothing —
  // neither the head nor any named reference — can reach it.
  const byId = new Map(viz.nodes.map((n) => [n.id, n]));
  const order = viz.nodes.map((n) => n.id).sort((a, b) => a - b);
  const seen = new Set<number>();
  for (const start of [viz.head, ...Object.values(viz.marks)]) {
    let cur = start;
    while (cur !== null && !seen.has(cur)) {
      seen.add(cur);
      cur = byId.get(cur)?.next ?? null;
    }
  }
  // A learner's call or return step records no variables, so nothing can be called unreachable there.
  const named = viz.learner === undefined || viz.head !== null || Object.keys(viz.marks).length > 0;
  const link = (id: number | null) => (id === null ? 'null' : id === -1 ? 'not a drawn node' : `#${String(id)}`);
  const marksAt = (id: number | null) =>
    Object.entries(viz.marks)
      .filter(([, v]) => v === id)
      .map(([k]) => k);
  return (
    <div className="viz">
      <ol className="viz-list" aria-label="Linked list nodes, each in a fixed position; the arrows are the next pointers">
        {viz.learner?.noHead !== true && <li className="viz-list__head">head → {link(viz.head)}</li>}
        {order.map((id) => {
          const n = byId.get(id);
          if (n === undefined) return null;
          const m = marksAt(id);
          return (
            <li key={id} className="viz-node" data-marked={m.length > 0 || undefined} data-detached={(named && !seen.has(id)) || undefined}>
              <span className="viz-node__value">{n.value}</span>
              <span className="viz-node__id">#{id}</span>
              <span className="viz-node__next">next → {link(n.next)}</span>
              {m.length > 0 && <span className="viz-node__marks">{m.join(' ')}</span>}
            </li>
          );
        })}
      </ol>
      <p className="viz-note">
        {Object.entries(viz.marks)
          .map(([k, v]) => `${k} = ${link(v)}`)
          .join(' · ')}
      </p>
      {viz.learner !== undefined && (
        <>
          <ul className="viz-chains" aria-label="Following next from each starting node">
            {chains(viz).map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          {named && order.some((id) => !seen.has(id)) && <p className="viz-note">Dashed: no variable visible at this step reaches the node.</p>}
          {viz.learner.cut && <p className="viz-note">Showing the first {order.length} nodes; the rest are not drawn.</p>}
        </>
      )}
    </div>
  );
}

/**
 * The list written out as chains, so a reversal half done reads as the two lists it is and a cycle
 * says where it closes. A chain starts at each node nothing points to (and, for a pure cycle, at
 * its first node).
 */
function chains(viz: Of<'list'>): string[] {
  const byId = new Map(viz.nodes.map((n) => [n.id, n]));
  const pointed = new Set(viz.nodes.map((n) => n.next));
  const written = new Set<number>();
  const out: string[] = [];
  const names = (id: number) =>
    Object.entries(viz.marks)
      .filter(([, v]) => v === id)
      .map(([k]) => k);
  for (const start of [...viz.nodes.filter((n) => !pointed.has(n.id)), ...viz.nodes]) {
    if (written.has(start.id)) continue;
    const here = new Set<number>();
    const parts: string[] = [];
    let cur: number | null = start.id;
    while (cur !== null) {
      const n = byId.get(cur);
      if (n === undefined) {
        parts.push('not a drawn node');
        break;
      }
      if (here.has(cur)) {
        parts.push(`back to #${String(cur)} (cycle)`);
        break;
      }
      here.add(cur);
      written.add(cur);
      parts.push(String(n.value));
      cur = n.next;
    }
    if (cur === null) parts.push('null');
    const from = names(start.id);
    out.push(`${from.length > 0 ? from.join(', ') : `#${String(start.id)}`}: ${parts.join(' → ')}`);
  }
  return out;
}

/* ------------------------------------------------------------------ trees */

interface Placed {
  readonly id: number;
  readonly x: number;
  readonly y: number;
}

/**
 * In-order x, depth y: a standard layout, derived from the structure and nothing else. Several
 * roots (a learner's detached subtree) sit side by side; a node reached twice is placed once.
 */
function layoutBinary(
  nodes: ReadonlyArray<{ id: number; left: number | null; right: number | null }>,
  root: number | null,
  others: ReadonlyArray<number> = [],
): Placed[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const out: Placed[] = [];
  let x = 0;
  const seen = new Set<number>();
  const walk = (id: number | null, depth: number) => {
    if (id === null || depth > 40 || seen.has(id)) return;
    const n = byId.get(id);
    if (n === undefined) return;
    seen.add(id);
    walk(n.left, depth + 1);
    out.push({ id, x: x++, y: depth });
    walk(n.right, depth + 1);
  };
  walk(root, 0);
  for (const r of others) walk(r, 0);
  return out;
}

function TreeSvg({
  placed,
  edges,
  label,
  tone,
  text,
  caption,
}: {
  placed: ReadonlyArray<Placed>;
  edges: ReadonlyArray<readonly [number, number]>;
  label: (id: number) => string;
  tone: (id: number) => string | undefined;
  text?: (id: number) => string | undefined;
  caption: string;
}) {
  // Columns widen to fit the longest caption, so captions of neighbouring nodes never overlap.
  const longest = Math.max(0, ...placed.map((p) => Math.max(label(p.id).length, text?.(p.id)?.length ?? 0)));
  const W = Math.max(46, Math.ceil(longest * 7.5) + 12);
  const H = 56;
  const pos = new Map(placed.map((p) => [p.id, p]));
  const width = Math.max(1, ...placed.map((p) => p.x + 1)) * W;
  const height = (Math.max(0, ...placed.map((p) => p.y)) + 1) * H;
  return (
    <svg className="viz-svg" width={width} height={height} viewBox={`0 0 ${String(width)} ${String(height)}`} role="img" aria-label={caption}>
      {edges.map(([a, b]) => {
        const p = pos.get(a);
        const q = pos.get(b);
        if (p === undefined || q === undefined) return null;
        return <line key={`${String(a)}-${String(b)}`} className="viz-svg__edge" x1={p.x * W + W / 2} y1={p.y * H + 22} x2={q.x * W + W / 2} y2={q.y * H + 22} />;
      })}
      {placed.map((p) => (
        <g key={p.id} className="viz-svg__node" data-tone={tone(p.id)}>
          <circle cx={p.x * W + W / 2} cy={p.y * H + 22} r={17} />
          <text x={p.x * W + W / 2} y={p.y * H + 22} dominantBaseline="central" textAnchor="middle">
            {label(p.id)}
          </text>
          {text?.(p.id) !== undefined && (
            <text className="viz-svg__sub" x={p.x * W + W / 2} y={p.y * H + 48} textAnchor="middle">
              {text(p.id)}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

function TreeViz({ viz }: { viz: Of<'tree'> }) {
  if (viz.learner !== undefined) return <LearnerTree viz={viz} learner={viz.learner} />;
  const placed = layoutBinary(viz.nodes, viz.root);
  const value = new Map(viz.nodes.map((n) => [n.id, n.value]));
  const edges = viz.nodes.flatMap((n) => [
    ...(n.left === null ? [] : [[n.id, n.left] as const]),
    ...(n.right === null ? [] : [[n.id, n.right] as const]),
  ]);
  return (
    <div className="viz">
      {viz.root === null ? (
        <p className="viz-note">The tree is empty.</p>
      ) : (
        <TreeSvg
          caption="Binary tree"
          placed={placed}
          edges={edges}
          label={(id) => String(value.get(id) ?? '')}
          tone={(id) => (id === viz.current ? 'current' : viz.queue.includes(id) ? 'queued' : viz.visited.includes(id) ? 'done' : undefined)}
        />
      )}
      <p className="viz-note">
        Queue (front first): {viz.queue.length === 0 ? 'empty' : viz.queue.map((id) => value.get(id)).join(', ')}
      </p>
      <p className="viz-note">
        Output: {viz.output.length === 0 ? '[]' : `[${viz.output.map((lvl) => `[${lvl.join(', ')}]`).join(', ')}]`}
      </p>
      <Legend items={[['current', 'being processed'], ['queued', 'in the queue'], ['done', 'visited']]} />
    </div>
  );
}

/** A tree from the learner's own run: variable names under the nodes they hold; no visit order is claimed. */
function LearnerTree({ viz, learner }: { viz: Of<'tree'>; learner: NonNullable<Of<'tree'>['learner']> }) {
  const value = new Map(viz.nodes.map((n) => [n.id, n.value]));
  const edges = viz.nodes.flatMap((n) => [
    ...(n.left === null ? [] : [[n.id, n.left] as const]),
    ...(n.right === null ? [] : [[n.id, n.right] as const]),
  ]);
  const names = new Map<number, string[]>();
  for (const [k, v] of Object.entries(learner.marks)) if (v !== null) names.set(v, [...(names.get(v) ?? []), k]);
  const held = new Set(learner.groups.flatMap(([, ids]) => ids));
  const nulls = Object.entries(learner.marks).filter(([, v]) => v === null);
  const children = new Set(edges.map(([, b]) => b));
  const placed = layoutBinary(viz.nodes, viz.root, [...viz.nodes.filter((n) => !children.has(n.id)), ...viz.nodes].map((n) => n.id));
  return (
    <div className="viz">
      <div className="viz-scroll">
        <TreeSvg
          caption={`Your binary tree, ${String(viz.nodes.length)} nodes${[...names].map(([id, k]) => `; ${k.join(' and ')} at ${String(value.get(id))}`).join('')}`}
          placed={placed}
          edges={edges}
          label={(id) => String(value.get(id) ?? '')}
          text={(id) => names.get(id)?.join(' ')}
          tone={(id) => (names.get(id)?.some((k) => k !== 'root') === true ? 'current' : held.has(id) ? 'queued' : undefined)}
        />
      </div>
      {learner.groups.map(([k, ids]) => (
        <p key={k} className="viz-note">
          {k} holds the nodes: {ids.map((id) => value.get(id)).join(', ')}
        </p>
      ))}
      {nulls.length > 0 && <p className="viz-note">{nulls.map(([k]) => `${k} = null`).join(' · ')}</p>}
      {learner.cut && <p className="viz-note">Showing the first {viz.nodes.length} nodes; the rest are not drawn.</p>}
      <Legend items={[['current', 'a variable is on this node'], ...(held.size > 0 ? [['queued', 'held in a collection'] as const] : [])]} />
    </div>
  );
}

function GraphViz({ viz }: { viz: Of<'graph'> }) {
  const R = 110;
  const cx = 140;
  const learner = viz.learner;
  // The learner's picture writes variable names under the nodes, so it needs a little more room.
  const height = learner === undefined ? 260 : 284;
  const cy = height / 2 - (learner === undefined ? 0 : 6);
  const arrow = useId();
  const arrowed = learner !== undefined && viz.directed;
  const namesAt = (i: number) =>
    Object.entries(learner?.marks ?? {})
      .filter(([, v]) => v === i)
      .map(([k]) => k);
  const at = (i: number) => {
    const a = (2 * Math.PI * i) / Math.max(1, viz.n) - Math.PI / 2;
    return { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) };
  };
  const isTree = (u: number, v: number) => viz.treeEdges.some(([a, b]) => (a === u && b === v) || (!viz.directed && a === v && b === u));
  const isActive = (u: number, v: number) => viz.edge !== null && ((viz.edge[0] === u && viz.edge[1] === v) || (!viz.directed && viz.edge[0] === v && viz.edge[1] === u));
  // The learner's run is drawn in narrow columns too, so its table goes under the graph, not beside it.
  return (
    <div className={learner === undefined ? 'viz viz--split' : 'viz'}>
      <svg className="viz-svg viz-svg--graph" width={280} height={height} viewBox={`0 0 280 ${String(height)}`} role="img" aria-label={`Graph with ${String(viz.n)} nodes${Object.entries(learner?.marks ?? {}).map(([k, v]) => `; ${k} at ${String(v)}`).join('')}`}>
        {arrowed && (
          <defs>
            <marker id={arrow} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto">
              <path className="viz-svg__arrow" d="M0 0 L10 5 L0 10 z" />
            </marker>
          </defs>
        )}
        {viz.edges.map((e, k) => {
          const p = at(e.u);
          const q = at(e.v);
          // An arrow stops at the circle's edge, or its head would be hidden under the node.
          const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
          const cut = arrowed ? 16 / len : 0;
          return (
            <g key={k} className="viz-svg__gedge" data-tree={isTree(e.u, e.v) || undefined} data-active={isActive(e.u, e.v) || undefined}>
              <line x1={p.x} y1={p.y} x2={q.x - (q.x - p.x) * cut} y2={q.y - (q.y - p.y) * cut} markerEnd={arrowed ? `url(#${arrow})` : undefined} />
              {!Number.isNaN(e.w) && (
                <text x={(p.x + q.x) / 2} y={(p.y + q.y) / 2} dominantBaseline="central" textAnchor="middle">
                  {e.w}
                </text>
              )}
            </g>
          );
        })}
        {Array.from({ length: viz.n }, (_, i) => {
          const p = at(i);
          return (
            <g key={i} className="viz-svg__node" data-tone={i === viz.current || namesAt(i).length > 0 ? 'current' : viz.settled.includes(i) ? 'done' : viz.dist[i] !== null ? 'queued' : undefined}>
              <circle cx={p.x} cy={p.y} r={16} />
              <text x={p.x} y={p.y} dominantBaseline="central" textAnchor="middle">
                {i}
              </text>
              {namesAt(i).length > 0 && (
                <text className="viz-svg__sub" x={p.x} y={p.y + 28} textAnchor="middle">
                  {namesAt(i).join(' ')}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {learner === undefined ? (
        <>
          <table className="viz-table">
            <caption className="viz-table__cap">Distance from the source</caption>
            <thead>
              <tr>
                <th scope="col">node</th>
                <th scope="col">dist</th>
              </tr>
            </thead>
            <tbody>
              {viz.dist.map((d, i) => (
                <tr key={i} data-hot={i === viz.current || undefined}>
                  <td>{i}</td>
                  <td>{d === null ? '∞' : d}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="viz-note">
            {viz.frontierLabel}: {viz.frontier.length === 0 ? 'empty' : viz.frontier.join(', ')}
          </p>
          <Legend items={[['current', 'being settled'], ['queued', 'reached'], ['done', 'settled'], ['active', 'edge examined']]} />
        </>
      ) : (
        <>
          {learner.column !== null && (
            <table className="viz-table">
              <caption className="viz-table__cap">Your {learner.column.name}</caption>
              <thead>
                <tr>
                  <th scope="col">node</th>
                  <th scope="col">{learner.column.name}</th>
                </tr>
              </thead>
              <tbody>
                {learner.column.values.map((d, i) => (
                  <tr key={i} data-hot={namesAt(i).length > 0 || undefined}>
                    <td>{i}</td>
                    <td>{d}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="viz-note">
            Edges read from your <code>{learner.from}</code>.{viz.directed ? ' Arrows show which way each neighbour entry points.' : ''}
          </p>
          {learner.total > viz.n && (
            <p className="viz-note">
              Showing the first {viz.n} of {learner.total} nodes.
            </p>
          )}
          <Legend items={[['current', 'a variable is on this node'], ...(viz.settled.length > 0 ? [['done', 'marked visited in your code'] as const] : [])]} />
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ tables */

function GridViz({ viz }: { viz: Of<'grid'> }) {
  const isDep = (r: number, c: number) => viz.deps.some(([a, b]) => a === r && b === c);
  return (
    <div className="viz">
      <div className="viz-grid-wrap">
        <table className="viz-grid">
          <thead>
            <tr>
              <td />
              {viz.colLabels.map((c, j) => (
                <th key={j} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {viz.cells.map((row, r) => (
              <tr key={r}>
                <th scope="row">{viz.rowLabels[r]}</th>
                {row.map((cell, c) => (
                  <td
                    key={c}
                    data-tone={viz.tones[r]?.[c]}
                    data-current={(viz.current !== null && viz.current[0] === r && viz.current[1] === c) || undefined}
                    data-dep={isDep(r, c) || undefined}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Legend items={[['current', 'this step'], ['dep', viz.depsLabel]]} />
    </div>
  );
}

function StackViz({ viz }: { viz: Of<'stack'> }) {
  return (
    <div className="viz viz--split">
      <Cells caption="Input" values={viz.tokens} marks={viz.at === null ? {} : { i: viz.at }} highlight={viz.at === null ? [] : [viz.at]} />
      <div className="viz-stack" aria-label="Stack, top first">
        <p className="viz-table__cap">Stack (top first)</p>
        <ol className="viz-stack__list">
          {viz.stack.length === 0 ? <li className="viz-stack__empty">empty</li> : [...viz.stack].reverse().map((s, k) => <li key={k} data-top={k === 0 || undefined}>{s}</li>)}
        </ol>
      </div>
      <Cells caption="Output" values={viz.output.map((o) => (o === '' ? '·' : o))} marks={{}} highlight={viz.at === null ? [] : [viz.at]} />
    </div>
  );
}

function CallsViz({ viz }: { viz: Of<'calls'> }) {
  const kids = new Map<number | null, number[]>();
  for (const n of viz.tree) kids.set(n.parent, [...(kids.get(n.parent) ?? []), n.id]);
  const placed: Placed[] = [];
  let x = 0;
  const walk = (id: number, depth: number) => {
    const ch = kids.get(id) ?? [];
    if (ch.length === 0) {
      placed.push({ id, x: x++, y: depth });
      return;
    }
    const start = x;
    ch.forEach((c) => walk(c, depth + 1));
    placed.push({ id, x: (start + x - 1) / 2, y: depth });
  };
  (kids.get(null) ?? []).forEach((r) => walk(r, 0));
  const byId = new Map(viz.tree.map((n) => [n.id, n]));
  return (
    <div className="viz">
      <TreeSvg
        caption="Recursion tree: every call made so far, with the state it was called with"
        placed={placed}
        edges={viz.tree.filter((n) => n.parent !== null).map((n) => [n.parent ?? 0, n.id] as const)}
        label={(id) => byId.get(id)?.label ?? ''}
        text={(id) => byId.get(id)?.note}
        tone={(id) => (id === viz.current ? 'current' : byId.get(id)?.state === 'active' ? 'queued' : 'done')}
      />
      <p className="viz-note">Inside each node: the call’s argument. Under it: the state it was called with.</p>
      <p className="viz-note">Call stack (outermost first): {viz.frames.length === 0 ? 'empty' : viz.frames.join(' → ')}</p>
      <p className="viz-note">Collected: {viz.results.length === 0 ? 'nothing yet' : viz.results.join('  ')}</p>
      <Legend items={[['current', 'this call'], ['queued', 'on the stack'], ['done', 'returned']]} />
    </div>
  );
}

function BitsViz({ viz }: { viz: Of<'bits'> }) {
  return (
    <div className="viz">
      <table className="viz-bits">
        <tbody>
          {viz.rows.map((r, k) => (
            <tr key={k} data-hot={k === viz.hot || undefined}>
              <th scope="row">{r.label}</th>
              {Array.from({ length: viz.width }, (_, b) => {
                const bit = viz.width - 1 - b;
                const on = ((r.value >>> bit) & 1) === 1;
                return (
                  <td key={b} data-on={on || undefined}>
                    {on ? 1 : 0}
                  </td>
                );
              })}
              <td className="viz-bits__dec">{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HeapViz({ viz }: { viz: Of<'heap'> }) {
  const nodes = viz.values.map((_, i) => ({ id: i, left: 2 * i + 1 < viz.values.length ? 2 * i + 1 : null, right: 2 * i + 2 < viz.values.length ? 2 * i + 2 : null }));
  return (
    <div className="viz">
      {viz.values.length === 0 ? (
        <p className="viz-note">The heap is empty.</p>
      ) : (
        <TreeSvg
          caption="Min-heap drawn as a tree; index i has children 2i+1 and 2i+2"
          placed={layoutBinary(nodes, 0)}
          edges={nodes.flatMap((n) => [...(n.left === null ? [] : [[n.id, n.left] as const]), ...(n.right === null ? [] : [[n.id, n.right] as const])])}
          label={(id) => String(viz.values[id] ?? '')}
          tone={(id) => (viz.highlight.includes(id) ? 'current' : undefined)}
          text={(id) => `[${String(id)}]`}
        />
      )}
      <Cells caption="The same heap as the array it is stored in" values={viz.values} marks={{}} highlight={viz.highlight} />
      <p className="viz-note">Still to do: {viz.pending.length === 0 ? 'nothing' : viz.pending.join(', ')}</p>
      <p className="viz-note">Extracted: {viz.output.length === 0 ? 'nothing yet' : viz.output.join(', ')}</p>
    </div>
  );
}

function DsuViz({ viz }: { viz: Of<'dsu'> }) {
  const nodes = viz.parent.map((_, i) => i);
  const kids = new Map<number, number[]>();
  for (const i of nodes) if (viz.parent[i] !== i) kids.set(viz.parent[i] ?? i, [...(kids.get(viz.parent[i] ?? i) ?? []), i]);
  const placed: Placed[] = [];
  let x = 0;
  const walk = (id: number, depth: number, guard: number) => {
    if (guard > 64) return;
    const ch = kids.get(id) ?? [];
    if (ch.length === 0) {
      placed.push({ id, x: x++, y: depth });
      return;
    }
    const start = x;
    ch.forEach((c) => walk(c, depth + 1, guard + 1));
    placed.push({ id, x: (start + x - 1) / 2, y: depth });
  };
  nodes.filter((i) => viz.parent[i] === i).forEach((r) => walk(r, 0, 0));
  return (
    <div className="viz">
      <TreeSvg
        caption="Disjoint-set forest: each node points at its parent; a root is its own parent"
        placed={placed}
        edges={nodes.filter((i) => viz.parent[i] !== i).map((i) => [viz.parent[i] ?? i, i] as const)}
        label={(id) => String(id)}
        tone={(id) => (viz.highlight.includes(id) ? 'current' : viz.parent[id] === id ? 'done' : undefined)}
        text={(id) => (viz.parent[id] === id ? `size ${String(viz.size[id])}` : undefined)}
      />
      <Cells caption="parent[] array" values={viz.parent} marks={{}} highlight={viz.highlight} />
      <p className="viz-note">
        {viz.edge === null ? '' : `Pair ${String(viz.edge[0])}, ${String(viz.edge[1])} · `}
        {String(viz.components)} component(s)
      </p>
      {viz.answers.length > 0 && <p className="viz-note">Answers: {viz.answers.join(', ')}</p>}
    </div>
  );
}

function TrieViz({ viz }: { viz: Of<'trie'> }) {
  const kids = new Map<number | null, number[]>();
  for (const n of viz.nodes) kids.set(n.parent, [...(kids.get(n.parent) ?? []), n.id]);
  const placed: Placed[] = [];
  let x = 0;
  const walk = (id: number, depth: number) => {
    const ch = kids.get(id) ?? [];
    if (ch.length === 0) {
      placed.push({ id, x: x++, y: depth });
      return;
    }
    const start = x;
    ch.forEach((c) => walk(c, depth + 1));
    placed.push({ id, x: (start + x - 1) / 2, y: depth });
  };
  (kids.get(null) ?? []).forEach((r) => walk(r, 0));
  const byId = new Map(viz.nodes.map((n) => [n.id, n]));
  const learner = viz.learner;
  if (learner !== undefined) {
    const names = (id: number) =>
      Object.entries(learner.marks)
        .filter(([, v]) => v === id)
        .map(([k]) => k)
        .join(' ');
    return (
      <div className="viz">
        <div className="viz-scroll">
          <TreeSvg
            caption={`Your trie, ${String(viz.nodes.length)} nodes; ${String(viz.nodes.filter((n) => n.end > 0).length)} marked as the end of a word`}
            placed={placed}
            edges={viz.nodes.filter((n) => n.parent !== null).map((n) => [n.parent ?? 0, n.id] as const)}
            label={(id) => (byId.get(id)?.ch === '' ? '·' : (byId.get(id)?.ch ?? ''))}
            tone={(id) => (names(id) !== '' ? 'current' : (byId.get(id)?.end ?? 0) > 0 ? 'done' : undefined)}
            text={(id) => names(id) || undefined}
          />
        </div>
        {learner.cut && <p className="viz-note">Showing the first {viz.nodes.length} nodes; the rest are not drawn.</p>}
        <Legend items={[['current', 'a variable is on this node'], ['done', 'marked as the end of a word']]} />
      </div>
    );
  }
  return (
    <div className="viz">
      <p className="viz-note">
        {viz.word === '' ? 'No word in progress.' : `Word "${viz.word}"${viz.at === null ? '' : `, character ${String(viz.at + 1)}`}`}
      </p>
      <TreeSvg
        caption="Trie: one node per prefix; the root is the empty prefix"
        placed={placed}
        edges={viz.nodes.filter((n) => n.parent !== null).map((n) => [n.parent ?? 0, n.id] as const)}
        label={(id) => (byId.get(id)?.ch === '' ? '·' : (byId.get(id)?.ch ?? ''))}
        tone={(id) => (viz.path.at(-1) === id ? 'current' : viz.path.includes(id) ? 'queued' : (byId.get(id)?.end ?? 0) > 0 ? 'done' : undefined)}
        text={(id) => {
          const n = byId.get(id);
          return n === undefined || n.parent === null ? undefined : `${String(n.prefix)}/${String(n.end)}`;
        }}
      />
      <p className="viz-note">Under each node: words passing through / words ending there.</p>
      {viz.answers.length > 0 && <p className="viz-note">Answers: {viz.answers.join(', ')}</p>}
    </div>
  );
}

function SegViz({ viz }: { viz: Of<'segtree'> }) {
  const present = viz.tree.map((v, i) => (i > 0 && v !== null ? i : -1)).filter((i) => i > 0);
  const nodes = present.map((i) => ({ id: i, left: viz.tree[2 * i] !== undefined && viz.tree[2 * i] !== null ? 2 * i : null, right: viz.tree[2 * i + 1] !== undefined && viz.tree[2 * i + 1] !== null ? 2 * i + 1 : null }));
  return (
    <div className="viz">
      <TreeSvg
        caption={`Segment tree: each node holds the ${viz.measure} of the range written under it`}
        placed={layoutBinary(nodes, 1)}
        edges={nodes.flatMap((n) => [...(n.left === null ? [] : [[n.id, n.left] as const]), ...(n.right === null ? [] : [[n.id, n.right] as const])])}
        label={(id) => String(viz.tree[id] ?? '')}
        tone={(id) => (viz.used.includes(id) ? 'done' : viz.visiting.includes(id) ? 'current' : undefined)}
        text={(id) => {
          const r = viz.ranges[id];
          return r === null || r === undefined ? undefined : `${String(r[0])}..${String(r[1])}`;
        }}
      />
      <Cells caption="The array" values={viz.values} marks={{}} highlight={[]} range={viz.query} />
      {viz.answers.length > 0 && <p className="viz-note">Answers: {viz.answers.join(', ')}</p>}
      <Legend items={[['current', 'visited'], ['done', 'where the answer came from'], ['range', 'query range']]} />
    </div>
  );
}

function SieveViz({ viz }: { viz: Of<'sieve'> }) {
  return (
    <div className="viz">
      <ol className="viz-sieve" aria-label={`Numbers 0 to ${String(viz.n)}`}>
        {viz.marks.map((m, i) => (
          <li key={i} data-mark={m} data-current={i === viz.current || undefined} data-hit={i === viz.hit || undefined}>
            {i}
          </li>
        ))}
      </ol>
      <Legend items={[['prime', 'prime'], ['composite', 'crossed out'], ['unknown', 'not decided yet'], ['current', 'current prime'], ['hit', 'crossed this step']]} />
    </div>
  );
}

function TextViz({ viz }: { viz: Of<'text'> }) {
  return (
    <div className="viz">
      <Cells caption="The text" values={[...viz.text]} marks={{ ...(viz.i === null ? {} : { i: viz.i }), ...(viz.j === null ? {} : { len: viz.j }) }} highlight={viz.i === null ? [] : [viz.i]} range={viz.j === null || viz.j === 0 ? null : [0, viz.j - 1]} />
      <p className="viz-table__cap">{viz.tableLabel}</p>
      <Cells caption={viz.tableLabel} values={viz.table.map((v) => (v === null ? '·' : v))} marks={{}} highlight={viz.i === null ? [] : [viz.i]} />
    </div>
  );
}

function IntervalsViz({ viz }: { viz: Of<'intervals'> }) {
  const max = Math.max(1, ...viz.items.map((m) => m.end));
  const byId = new Map(viz.items.map((m) => [m.id, m]));
  return (
    <div className="viz">
      <ol className="viz-intervals" aria-label="Intervals in the order they are considered">
        {viz.order.map((id) => {
          const m = byId.get(id);
          if (m === undefined) return null;
          const state = viz.chosen.includes(id) ? 'chosen' : viz.rejected.includes(id) ? 'rejected' : id === viz.current ? 'current' : undefined;
          return (
            <li key={id} className="viz-interval" data-state={state}>
              <span className="viz-interval__label">
                #{id} [{m.start}, {m.end}]
              </span>
              <span className="viz-interval__track">
                <span className="viz-interval__bar" style={{ marginLeft: `${String((m.start / max) * 100)}%`, width: `${String(Math.max(1, ((m.end - m.start) / max) * 100))}%` }} />
              </span>
            </li>
          );
        })}
      </ol>
      <p className="viz-note">{viz.boundary === null ? 'Nothing chosen yet.' : `The last chosen interval ends at ${String(viz.boundary)}; the next must start after it.`}</p>
      <Legend items={[['chosen', 'chosen'], ['rejected', 'overlaps — skipped'], ['current', 'considering']]} />
    </div>
  );
}

/* ------------------------------------------------------------------ the learner's data */

/** One panel per variable of the learner's own run, each drawn from the recorded value alone. */
function DataViz({ viz }: { viz: Of<'data'> }) {
  const changed = viz.panels.some((p) => p.changed.length > 0);
  const named = viz.panels.some((p) => p.type === 'grid' && p.at.length > 0);
  return (
    <div className="viz">
      {viz.panels.map((p) => (
        <section key={p.name} className="viz-panel" data-type={p.type} aria-label={`Your ${p.name}`}>
          <Panel panel={p} />
        </section>
      ))}
      {viz.hidden > 0 && <p className="viz-note">{viz.hidden} more not drawn; see the variable table.</p>}
      {(changed || named) && (
        <Legend items={[...(changed ? [['changed', 'changed since the previous step'] as const] : []), ...(named ? [['dep', 'named by the line about to run'] as const] : [])]} />
      )}
    </div>
  );
}

/** The positions a 1-based Fenwick entry stands for. */
function covers(i: number): string {
  if (i === 0) return '–';
  const low = i - (i & -i) + 1;
  return low === i ? String(i) : `${String(low)}–${String(i)}`;
}

/** The most entries drawn as a tree: six full levels. */
const TREE_DRAWN = 63;

function ImplicitTree({ panel }: { panel: Extract<DataPanel, { type: 'tree' }> }) {
  const end = Math.min(panel.values.length, TREE_DRAWN + panel.root);
  const child = (i: number) => (i < end ? i : null);
  const nodes = Array.from({ length: Math.max(0, end - panel.root) }, (_, k) => {
    const i = k + panel.root;
    const first = panel.root === 0 ? 2 * i + 1 : 2 * i;
    return { id: i, left: child(first), right: child(first + 1) };
  });
  return (
    <div className="viz-scroll">
      <TreeSvg
        caption={`${panel.name} as a binary tree, ${String(nodes.length)} entries`}
        placed={layoutBinary(nodes, panel.root)}
        edges={nodes.flatMap((n) => [...(n.left === null ? [] : [[n.id, n.left] as const]), ...(n.right === null ? [] : [[n.id, n.right] as const])])}
        label={(id) => panel.values[id] ?? ''}
        tone={(id) => (panel.changed.includes(id) ? 'queued' : undefined)}
        text={(id) => `[${String(id)}]`}
      />
    </div>
  );
}

/** The sets as trees, roots on top. Elements whose links go round without reaching a root are named, not drawn. */
function ParentForest({ panel }: { panel: Extract<DataPanel, { type: 'forest' }> }) {
  const all = panel.parent.map((_, i) => i);
  const kids = new Map<number, number[]>();
  for (const i of all) if (panel.parent[i] !== i) kids.set(panel.parent[i]!, [...(kids.get(panel.parent[i]!) ?? []), i]);
  const placed: Placed[] = [];
  let x = 0;
  const walk = (id: number, depth: number) => {
    const under = kids.get(id) ?? [];
    const start = x;
    under.forEach((c) => walk(c, depth + 1));
    placed.push({ id, x: under.length === 0 ? x++ : (start + x - 1) / 2, y: depth });
  };
  const roots = all.filter((i) => panel.parent[i] === i);
  roots.forEach((r) => walk(r, 0));
  const drawn = new Set(placed.map((p) => p.id));
  const looping = all.filter((i) => !drawn.has(i));
  const names = (id: number) =>
    Object.entries(panel.marks)
      .filter(([, at]) => at === id)
      .map(([k]) => k)
      .join(' ');
  return (
    <>
      <div className="viz-scroll">
        <TreeSvg
          caption={`${String(roots.length)} set${roots.length === 1 ? '' : 's'} in ${panel.name}, one tree each`}
          placed={placed}
          edges={placed.filter((p) => panel.parent[p.id] !== p.id).map((p) => [panel.parent[p.id]!, p.id] as const)}
          label={(id) => String(id)}
          tone={(id) => (panel.changed.includes(id) ? 'queued' : panel.parent[id] === id ? 'done' : undefined)}
          text={(id) => names(id) || undefined}
        />
      </div>
      {looping.length > 0 && <p className="viz-note">These never reach a root (their links go round): {looping.join(', ')}.</p>}
      <p className="viz-note">
        {roots.length} set{roots.length === 1 ? '' : 's'}; a root points at itself.
      </p>
    </>
  );
}

const USED_AS = {
  stack: 'used as a stack: last in, first out',
  queue: 'used as a queue: first in, first out',
  deque: 'added to or removed from at both ends',
} as const;

function Panel({ panel }: { panel: DataPanel }) {
  const title = (note: string) => (
    <p className="viz-table__cap">
      <code className="viz-panel__name">{panel.name}</code> {note}
    </p>
  );
  switch (panel.type) {
    case 'row':
      return (
        <>
          {title(panel.fenwick === true ? 'a Fenwick tree (your code steps by i & -i)' : panel.chars ? 'characters, by index' : panel.use === undefined ? '' : USED_AS[panel.use])}
          {panel.values.length === 0 ? (
            <p className="viz-note">empty</p>
          ) : (
            <Cells
              caption={`${panel.name}, ${String(panel.values.length)} items`}
              values={panel.values}
              marks={panel.marks}
              highlight={panel.changed}
              {...(panel.fenwick === true ? { under: panel.values.map((_, i) => covers(i)) } : {})}
            />
          )}
          {panel.fenwick === true && <p className="viz-note">Under each index from 1: the positions that entry covers in a Fenwick tree.</p>}
          {panel.more > 0 && <p className="viz-note">{panel.more} more not shown.</p>}
        </>
      );
    case 'spans': {
      const range = Math.max(1, panel.hi - panel.lo);
      return (
        <>
          {title('intervals, to one scale')}
          <ol className="viz-intervals">
            {panel.spans.map(([start, end], i) => (
              <li key={i} className="viz-interval" data-state={panel.changed.includes(i) ? 'current' : undefined}>
                <span className="viz-interval__label">
                  [{start}, {end}]
                  {Object.entries(panel.marks)
                    .filter(([, at]) => at === i)
                    .map(([k]) => ` ${k}`)
                    .join('')}
                </span>
                <span className="viz-interval__track">
                  <span className="viz-interval__bar" style={{ marginLeft: `${String(((start - panel.lo) / range) * 100)}%`, width: `${String(Math.max(1, ((end - start) / range) * 100))}%` }} />
                </span>
              </li>
            ))}
          </ol>
          {panel.more > 0 && <p className="viz-note">{panel.more} more not shown.</p>}
        </>
      );
    }
    case 'picture':
      return <VizView viz={panel.viz} />;
    case 'forest':
      return (
        <>
          {title('read as parent links: each element points at its entry')}
          <ParentForest panel={panel} />
          <Cells caption={`${panel.name}, ${String(panel.parent.length)} items`} values={panel.parent} marks={panel.marks} highlight={panel.changed} />
        </>
      );
    case 'bits':
      return (
        <>
          <p className="viz-table__cap">Numbers your code works on bit by bit, in binary</p>
          <div className="viz-scroll">
            <BitsViz viz={{ kind: 'bits', width: panel.width, rows: panel.rows, hot: panel.rows.findIndex((r) => r.label === panel.changed[0]) }} />
          </div>
          {panel.rows.some((r) => r.value < 0) && <p className="viz-note">Negative numbers are in 32-bit two’s complement.</p>}
        </>
      );
    case 'tree':
      return (
        <>
          {title(panel.by === 'library' ? 'a heap, in the order the library keeps it' : `read as a tree: children of i at ${panel.root === 0 ? '2i+1 and 2i+2' : '2i and 2i+1'}, as your code indexes it`)}
          {panel.values.length <= panel.root ? <p className="viz-note">empty</p> : <ImplicitTree panel={panel} />}
          <Cells caption={`${panel.name}, ${String(panel.values.length)} items`} values={panel.values} marks={panel.marks} highlight={panel.changed} />
          {panel.root === 1 && panel.values.length > 0 && <p className="viz-note">Index 0 is not part of the tree.</p>}
          {panel.more > 0 && <p className="viz-note">{panel.more} more not shown.</p>}
        </>
      );
    case 'grid': {
      const width = Math.max(0, ...panel.rows.map((r) => r.length));
      const changed = new Set(panel.changed);
      const at = new Set(panel.at);
      return (
        <>
          {title('rows and columns')}
          <div className="viz-grid-wrap">
            <table className="viz-grid">
              <thead>
                <tr>
                  <td />
                  {Array.from({ length: width }, (_, j) => (
                    <th key={j} scope="col">
                      {j}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {panel.rows.map((cells, r) => (
                  <tr key={r}>
                    <th scope="row">{r}</th>
                    {cells.map((cell, c) => (
                      <td key={c} data-changed={changed.has(`${String(r)},${String(c)}`) || undefined} data-dep={at.has(`${String(r)},${String(c)}`) || undefined}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {panel.cut && <p className="viz-note">Only the first rows and columns are shown.</p>}
        </>
      );
    }
    case 'map':
      return (
        <>
          {title(panel.set ? 'set' : 'key and value')}
          {panel.entries.length === 0 ? (
            <p className="viz-note">empty</p>
          ) : panel.set ? (
            <ul className="viz-set">
              {panel.entries.map(([k]) => (
                <li key={k} data-changed={panel.changed.includes(k) || undefined}>
                  {k}
                </li>
              ))}
            </ul>
          ) : (
            <table className="viz-table">
              <thead>
                <tr>
                  <th scope="col">key</th>
                  <th scope="col">value</th>
                </tr>
              </thead>
              <tbody>
                {panel.entries.map(([k, v]) => (
                  <tr key={k} data-hot={panel.changed.includes(k) || undefined}>
                    <td>{k}</td>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {panel.more > 0 && <p className="viz-note">{panel.more} more not shown.</p>}
        </>
      );
  }
}

/* ------------------------------------------------------------------ call stack */

/** The learner's live calls at this step, innermost on top, in the same stack the reference pictures use. */
export function CallStack({ stack }: { stack: CallStackView }) {
  const hidden = stack.depth - stack.frames.length;
  return (
    <div className="viz-stack viz-calls" role="group" aria-label="Call stack, newest call first">
      <p className="viz-table__cap">
        Call stack: {stack.depth === 0 ? 'no call is running' : `${String(stack.depth)} call${stack.depth === 1 ? '' : 's'} deep, newest first`}
      </p>
      {stack.frames.length > 0 && (
        <ol className="viz-stack__list">
          {[...stack.frames].reverse().map((f, k) => (
            <li key={stack.depth - k} data-top={k === 0 || undefined}>
              {f.fn}({f.args.map(([name, v]) => `${name} = ${v}`).join(', ')})
            </li>
          ))}
        </ol>
      )}
      {hidden > 0 && <p className="viz-note">…and {hidden} outer calls not listed.</p>}
    </div>
  );
}
