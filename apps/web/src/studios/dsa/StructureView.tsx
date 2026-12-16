import type { Snapshot } from '@odyssey/engine-dsa';
import './StructureView.css';

/**
 * The structure, drawn.
 *
 * Two things govern this file.
 *
 * **Nothing here is `real`.** The engine reports which nodes exist, what they hold and what they
 * point at; it has no opinion whatsoever about pixels. Every coordinate below is computed from
 * that report, so the whole drawing is `derived` and the panel says so once, in words, rather
 * than letting a picture imply it was measured (ADR-0015 decision 1).
 *
 * **Nothing is interpolated.** A frame is drawn from one engine-emitted snapshot and from no
 * other source. There is no tweening between steps, because a position invented between two real
 * states is exactly the kind of plausible fiction the product exists to refuse.
 */
export function StructureView({ snapshot }: { snapshot: Snapshot }) {
  if (snapshot.kind === 'array') return <ArrayView snapshot={snapshot} />;
  if (snapshot.kind === 'list') return <ListView snapshot={snapshot} />;
  return <TreeView snapshot={snapshot} />;
}

/** The screen-reader equivalent of the drawing. Not a summary — the same facts, as a sentence. */
export function structureText(snapshot: Snapshot): string {
  if (snapshot.kind === 'array') {
    const used = snapshot.cells
      .filter((c) => c.index < snapshot.length)
      .map((c) => `index ${String(c.index)} holds ${String(c.value ?? 0)}`);
    const spare = snapshot.capacity - snapshot.length;
    const win =
      snapshot.window === undefined
        ? ''
        : ` The search has narrowed to indexes ${String(snapshot.window.lo)} to ${String(snapshot.window.hi)}.`;
    return `An array of ${String(snapshot.length)} element(s) in ${String(snapshot.capacity)} slot(s), ${String(spare)} of them spare. ${used.join(', ')}.${win}`;
  }
  if (snapshot.kind === 'list') {
    const order = chainOf(snapshot);
    return order.length === 0
      ? 'An empty linked list.'
      : `A linked list of ${String(order.length)} node(s), head first: ${order.map((n) => String(n.value)).join(', then ')}.`;
  }
  const lines = snapshot.nodes.map((n) => {
    const kids: string[] = [];
    if (n.left !== null) kids.push(`left child ${String(valueOf(snapshot, n.left))}`);
    if (n.right !== null) kids.push(`right child ${String(valueOf(snapshot, n.right))}`);
    return `${String(n.value)}${kids.length === 0 ? ' is a leaf' : ` has ${kids.join(' and ')}`}`;
  });
  return snapshot.nodes.length === 0
    ? 'An empty tree.'
    : `A tree of ${String(snapshot.nodes.length)} node(s), rooted at ${String(valueOf(snapshot, snapshot.root))}. ${lines.join('. ')}.`;
}

/* --------------------------------------------------------------------- array */

function ArrayView({ snapshot }: { snapshot: Extract<Snapshot, { kind: 'array' }> }) {
  const cursor = new Set(snapshot.cursor);
  return (
    <div className="struct struct--array">
      <ol className="struct__slots" aria-hidden="true">
        {snapshot.cells.map((cell) => {
          const used = cell.index < snapshot.length;
          const inWindow =
            snapshot.window !== undefined &&
            cell.index >= snapshot.window.lo &&
            cell.index <= snapshot.window.hi;
          return (
            <li
              className="struct__slot"
              key={cell.index}
              data-used={used}
              data-touched={cursor.has(cell.index)}
              data-window={inWindow}
            >
              <span className="struct__slot-value u-mono">
                {used && cell.value !== null ? cell.value : ''}
              </span>
              <span className="struct__slot-index u-mono">{cell.index}</span>
            </li>
          );
        })}
      </ol>
      <p className="struct__legend">
        <span className="struct__len u-mono">length {snapshot.length}</span>
        <span className="struct__cap u-mono">capacity {snapshot.capacity}</span>
        {snapshot.capacity > snapshot.length && (
          <span className="struct__spare">
            {snapshot.capacity - snapshot.length} spare slot(s), already allocated
          </span>
        )}
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------------- list */

function chainOf(
  snapshot: Extract<Snapshot, { kind: 'list' }>,
): ReadonlyArray<{ id: number; value: number }> {
  const byId = new Map(snapshot.nodes.map((n) => [n.id, n]));
  const out: Array<{ id: number; value: number }> = [];
  const seen = new Set<number>();
  let at = snapshot.head;
  while (at !== null && !seen.has(at)) {
    seen.add(at);
    const node = byId.get(at);
    if (node === undefined) break;
    out.push({ id: node.id, value: node.value });
    at = node.next;
  }
  return out;
}

function ListView({ snapshot }: { snapshot: Extract<Snapshot, { kind: 'list' }> }) {
  const chain = chainOf(snapshot);
  const cursor = new Set(snapshot.cursor);
  const orphans = snapshot.nodes.filter((n) => !chain.some((c) => c.id === n.id));
  return (
    <div className="struct struct--list">
      {chain.length === 0 && orphans.length === 0 ? (
        <p className="struct__empty">The list is empty. head points at nothing.</p>
      ) : (
        <ol className="struct__chain" aria-hidden="true">
          {chain.map((node, i) => (
            <li className="struct__node-wrap" key={node.id}>
              {i === 0 && <span className="struct__head">head</span>}
              <span className="struct__node" data-touched={cursor.has(node.id)}>
                <span className="struct__node-value u-mono">{node.value}</span>
              </span>
              <span className="struct__arrow" aria-hidden="true">
                {i === chain.length - 1 ? '⦸' : '→'}
              </span>
            </li>
          ))}
        </ol>
      )}
      {orphans.length > 0 && (
        <p className="struct__orphans">
          {orphans.length} node(s) exist but are not reachable from head
        </p>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------- tree */

function valueOf(snapshot: Extract<Snapshot, { kind: 'tree' }>, id: number | null): number | '—' {
  if (id === null) return '—';
  return snapshot.nodes.find((n) => n.id === id)?.value ?? '—';
}

interface Placed {
  readonly id: number;
  readonly value: number;
  readonly col: number;
  readonly depth: number;
  readonly parent: number | null;
}

/**
 * Place every node: column from the in-order position, row from the depth.
 *
 * This is the `derived` part, and it is the whole of it. In-order columns are what make a
 * degenerate tree *look* degenerate — a chain leans visibly, which is the point of lesson 6.
 */
function placeTree(snapshot: Extract<Snapshot, { kind: 'tree' }>): ReadonlyArray<Placed> {
  const byId = new Map(snapshot.nodes.map((n) => [n.id, n]));
  const placed: Placed[] = [];
  const seen = new Set<number>();
  let col = 0;
  const walk = (id: number | null, depth: number, parent: number | null): void => {
    if (id === null || seen.has(id)) return;
    seen.add(id);
    const node = byId.get(id);
    if (node === undefined) return;
    walk(node.left, depth + 1, id);
    placed.push({ id, value: node.value, col: col++, depth, parent });
    walk(node.right, depth + 1, id);
  };
  walk(snapshot.root, 0, null);
  return placed;
}

const COL = 56;
const ROW = 64;
const R = 18;

function TreeView({ snapshot }: { snapshot: Extract<Snapshot, { kind: 'tree' }> }) {
  const placed = placeTree(snapshot);
  const cursor = new Set(snapshot.cursor);
  if (placed.length === 0) {
    return (
      <div className="struct struct--tree">
        <p className="struct__empty">The tree is empty. There is no root yet.</p>
      </div>
    );
  }
  const cols = Math.max(...placed.map((p) => p.col)) + 1;
  const rows = Math.max(...placed.map((p) => p.depth)) + 1;
  const width = cols * COL;
  const height = rows * ROW;
  const at = (p: Placed) => ({ x: p.col * COL + COL / 2, y: p.depth * ROW + ROW / 2 });
  const byId = new Map(placed.map((p) => [p.id, p]));

  return (
    <div className="struct struct--tree">
      <svg
        className="struct__svg"
        viewBox={`0 0 ${String(width)} ${String(height)}`}
        width={width}
        height={height}
        role="presentation"
      >
        {placed.map((p) => {
          if (p.parent === null) return null;
          const parent = byId.get(p.parent);
          if (parent === undefined) return null;
          const a = at(parent);
          const b = at(p);
          return (
            <line
              className="struct__edge"
              key={`e${String(p.id)}`}
              x1={a.x}
              y1={a.y + R}
              x2={b.x}
              y2={b.y - R}
            />
          );
        })}
        {placed.map((p) => {
          const { x, y } = at(p);
          return (
            <g className="struct__tnode" key={p.id} data-touched={cursor.has(p.id)}>
              <circle cx={x} cy={y} r={R} />
              <text x={x} y={y} dominantBaseline="central" textAnchor="middle">
                {p.value}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="struct__legend">
        <span className="struct__len u-mono">{placed.length} node(s)</span>
        <span className="struct__cap u-mono">height {rows - 1} edge(s)</span>
      </p>
    </div>
  );
}
