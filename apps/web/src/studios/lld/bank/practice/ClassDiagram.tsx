import type { ClassDiagram as Diagram, DiagramEdge } from '@odyssey/engine-lld';
import { useId, useMemo } from 'react';
import { CHAR_W, fit, layoutDiagram } from './layout.js';

/**
 * The learner's own classes as an SVG class diagram, plus the same facts as tables (the text
 * alternative, reachable by keyboard). Every edge says where it came from: "declared" with the
 * line that shows it, or "seen at run time" when only a run of the scenarios showed it.
 */

const KIND_WORD: Record<DiagramEdge['kind'], string> = {
  extends: 'extends',
  implements: 'implements',
  has: 'holds',
  creates: 'creates',
};

export function evidenceOf(e: DiagramEdge, where: (line: number, className: string) => string, watched = true): string {
  if (!watched) return e.line === null ? 'declared (no line given)' : `declared (${where(e.line, e.from)})`;
  if (e.line !== null) return `declared (${where(e.line, e.from)})${e.seenAtRun ? ', also seen at run time' : ''}`;
  return 'seen at run time';
}

export function ClassDiagram({ diagram, where, caption, watched = true }: { diagram: Diagram; where: (line: number, className: string) => string; caption: string; /** False when the program was not watched at run time (C++): every edge is declared. */ watched?: boolean }) {
  const ids = useId();
  const layout = useMemo(() => layoutDiagram(diagram), [diagram]);
  const labels = layout.edges.map((p) => {
    const e = p.edge;
    const top = `${KIND_WORD[e.kind]}${e.field === undefined || e.field === '' ? '' : ` ${e.field}`}${e.many ? ' (many)' : ''}`;
    const bottom = e.line !== null ? `declared, ${where(e.line, e.from)}${e.seenAtRun ? ' + run' : ''}` 
      : watched
        ? 'seen at run time'
        : 'declared';
    return { top: fit(top, 28), bottom: fit(bottom, 28) };
  });
  // The picture's bounds include every label, so none is cut off at an edge.
  let minX = 0;
  let maxX = layout.width;
  layout.edges.forEach((p, i) => {
    const half = (Math.max(labels[i]?.top.length ?? 0, labels[i]?.bottom.length ?? 0) * CHAR_W) / 2 + 6;
    minX = Math.min(minX, p.lx - half);
    maxX = Math.max(maxX, p.lx + half);
  });
  const vbX = Math.floor(minX);
  const vbW = Math.ceil(maxX - vbX);

  if (diagram.nodes.length === 0) {
    return <p className="lpx__muted u-measure">Your code declares no classes yet, so there is nothing to draw. Write a class and it appears here.</p>;
  }

  return (
    <figure className="lpx-diagram" aria-labelledby={`${ids}-cap`}>
      <figcaption id={`${ids}-cap`} className="lpx__muted u-measure">
        {caption}
      </figcaption>
      <ul className="lpx-diagram__legend" aria-label="How to read the diagram">
        <li>
          <svg width="40" height="12" aria-hidden="true" focusable="false">
            <line x1="2" y1="6" x2="38" y2="6" className="lpx-edge lpx-edge--declared" />
          </svg>
          solid line: declared in your code (the line number is on it)
        </li>
        <li>
          <svg width="40" height="12" aria-hidden="true" focusable="false">
            <line x1="2" y1="6" x2="38" y2="6" className="lpx-edge lpx-edge--run" />
          </svg>
          dotted line: seen at run time only
        </li>
        <li>
          <svg width="40" height="12" aria-hidden="true" focusable="false">
            <line x1="2" y1="6" x2="38" y2="6" className="lpx-edge lpx-edge--creates" />
          </svg>
          dashed line: creates
        </li>
        <li>triangle at the end: extends or implements; diamond at the start: holds</li>
      </ul>
      <div className="lpx-diagram__scroll" tabIndex={0} role="region" aria-label="Class diagram, scrolls sideways">
        <svg
          className="lpx-diagram__svg"
          width={vbW}
          height={layout.height}
          viewBox={`${String(vbX)} 0 ${String(vbW)} ${String(layout.height)}`}
          role="img"
          aria-label={`Class diagram of your code: ${String(diagram.nodes.length)} classes and ${String(diagram.edges.length)} relations. The same facts are in the tables below.`}
        >
          <defs>
            <marker id={`${ids}-tri`} viewBox="0 0 12 12" refX="11" refY="6" markerWidth="12" markerHeight="12" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
              <path d="M1 1 L11 6 L1 11 Z" className="lpx-mark lpx-mark--hollow" />
            </marker>
            <marker id={`${ids}-dia`} viewBox="0 0 14 10" refX="1" refY="5" markerWidth="14" markerHeight="10" orient="auto" markerUnits="userSpaceOnUse">
              <path d="M1 5 L7 1 L13 5 L7 9 Z" className="lpx-mark lpx-mark--hollow" />
            </marker>
            <marker id={`${ids}-arr`} viewBox="0 0 12 12" refX="11" refY="6" markerWidth="10" markerHeight="10" orient="auto" markerUnits="userSpaceOnUse">
              <path d="M1 1 L11 6 L1 11" className="lpx-mark lpx-mark--open" />
            </marker>
          </defs>
          {layout.edges.map((p, i) => {
            const e = p.edge;
            const cls = `lpx-edge ${e.kind === 'creates' ? 'lpx-edge--creates' : e.line === null && watched ? 'lpx-edge--run' : 'lpx-edge--declared'}`;
            const end = e.kind === 'extends' || e.kind === 'implements' ? `url(#${ids}-tri)` : e.kind === 'creates' ? `url(#${ids}-arr)` : undefined;
            const start = e.kind === 'has' ? `url(#${ids}-dia)` : undefined;
            const d = p.self ? `M${String(p.x1)} ${String(p.y1)} c 40 -20 40 44 0 24` : `M${String(p.x1)} ${String(p.y1)} L${String(p.x2)} ${String(p.y2)}`;
            return <path key={`e${String(i)}`} d={d} className={cls} fill="none" markerEnd={end} markerStart={start} />;
          })}
          {layout.boxes.map((b) => (
            <g key={b.name} className="lpx-node">
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="4" className="lpx-node__box" />
              {b.stereotype !== null && (
                <text x={b.x + b.w / 2} y={b.y + 16} textAnchor="middle" className="lpx-node__stereo">
                  {b.stereotype}
                </text>
              )}
              <text x={b.x + b.w / 2} y={b.y + (b.stereotype === null ? 16 : 32)} textAnchor="middle" className="lpx-node__name">
                {b.title}
              </text>
              <line x1={b.x} x2={b.x + b.w} y1={b.y + (b.stereotype === null ? 22 : 38)} y2={b.y + (b.stereotype === null ? 22 : 38)} className="lpx-node__rule" />
              {(b.fields.length === 0 ? ['(no fields)'] : b.fields).map((f, i) => (
                <text key={`f${String(i)}`} x={b.x + 8} y={b.y + (b.stereotype === null ? 22 : 38) + 8 + 12 + i * 16} className={b.fields.length === 0 ? 'lpx-node__none' : 'lpx-node__member'}>
                  {f}
                </text>
              ))}
              <line x1={b.x} x2={b.x + b.w} y1={b.divider} y2={b.divider} className="lpx-node__rule" />
              {(b.methods.length === 0 ? ['(no methods)'] : b.methods).map((m, i) => (
                <text key={`m${String(i)}`} x={b.x + 8} y={b.divider + 4 + 12 + i * 16} className={b.methods.length === 0 ? 'lpx-node__none' : 'lpx-node__member'}>
                  {m}
                </text>
              ))}
            </g>
          ))}
          {layout.edges.map((p, i) => {
            const l = labels[i];
            if (l === undefined) return null;
            const w = Math.max(l.top.length, l.bottom.length) * CHAR_W + 8;
            return (
              <g key={`l${String(i)}`} className="lpx-elabel">
                <rect x={p.lx - w / 2} y={p.ly - 15} width={w} height={30} rx="3" className="lpx-elabel__bg" />
                <text x={p.lx} y={p.ly - 3} textAnchor="middle" className="lpx-elabel__top">
                  {l.top}
                </text>
                <text x={p.lx} y={p.ly + 11} textAnchor="middle" className="lpx-elabel__bottom">
                  {l.bottom}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <h5 className="lpx__h5">The diagram as text: classes</h5>
      <div className="lpx__scroll" tabIndex={0} role="region" aria-label="Your classes as a table">
        <table className="lpx__table">
          <thead>
            <tr>
              <th scope="col">Class</th>
              <th scope="col">Declared at</th>
              <th scope="col">Fields</th>
              <th scope="col">Methods</th>
            </tr>
          </thead>
          <tbody>
            {diagram.nodes.map((n) => (
              <tr key={n.name}>
                <th scope="row" className="u-mono">
                  {n.name}
                  {n.kind === 'class' ? '' : ` (${n.kind})`}
                </th>
                <td className="u-mono">{where(n.line, n.name)}</td>
                <td className="u-mono">{n.fields.length === 0 ? 'none' : n.fields.map((f) => `${f.name}${f.holds === null ? '' : `: ${f.holds}`}`).join(', ')}</td>
                <td className="u-mono">{n.methods.length === 0 ? 'none' : n.methods.map((m) => (m.kind === 'constructor' ? 'constructor' : `${m.name}()`)).join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h5 className="lpx__h5">The diagram as text: relations</h5>
      {diagram.edges.length === 0 ? (
        <p className="lpx__muted u-measure">No relations between your classes were found: none is declared in the code, and no run has shown one yet.</p>
      ) : (
        <div className="lpx__scroll" tabIndex={0} role="region" aria-label="Relations between your classes as a table">
          <table className="lpx__table">
            <thead>
              <tr>
                <th scope="col">From</th>
                <th scope="col">Relation</th>
                <th scope="col">To</th>
                <th scope="col">Field</th>
                <th scope="col">Evidence</th>
              </tr>
            </thead>
            <tbody>
              {diagram.edges.map((e, i) => (
                <tr key={`${e.from}-${e.kind}-${e.to}-${e.field ?? ''}-${String(i)}`}>
                  <th scope="row" className="u-mono">
                    {e.from}
                  </th>
                  <td>
                    {KIND_WORD[e.kind]}
                    {e.many ? ' (one to many)' : ''}
                  </td>
                  <td className="u-mono">{e.to}</td>
                  <td className="u-mono">{e.field === undefined || e.field === '' ? '—' : e.field}</td>
                  <td>{evidenceOf(e, where, watched)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {diagram.external.length > 0 && (
        <p className="lpx__muted u-measure">
          Names your classes use that are not classes in your code (not drawn): {diagram.external.map((x) => `${x.name} (used by ${x.usedBy})`).join(', ')}.
        </p>
      )}
      {diagram.duplicates.length > 0 && (
        <p className="lpx__muted u-measure">Declared twice (the first is drawn): {diagram.duplicates.map((d) => `${d.name} at ${where(d.line, d.name)}`).join(', ')}.</p>
      )}
    </figure>
  );
}
