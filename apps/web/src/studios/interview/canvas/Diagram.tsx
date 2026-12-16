import type { ComponentEval, Design } from '@odyssey/engine-sysdesign';
import { useEffect, useId, useRef, useState } from 'react';
import { layerDesign } from './layout.js';
import { StateMark, stateText, type NodeState } from './marks.js';

/**
 * The learner's design, drawn. Laid out by `layerDesign()` (no layout library), sized to its
 * container so text stays at its real size, and scrolled inside its own box when a layer is wider
 * than the screen. Each box's state from the model is carried by three channels: a drawn mark, the
 * words (OK / AT RISK / SATURATED / NO TRAFFIC), and the border colour and style. The same numbers
 * are in the table below it, which is the accessible version of this picture.
 */

const NODE_H = 84;
const GAP_Y = 56;
const GAP_X = 16;
const PAD = 12;
const MIN_NODE = 132;
const MAX_NODE = 184;
/** Average width of one character at the node font size, for wrapping labels into the box. */
const CHAR_W = 7;

function wrap(text: string, maxChars: number, lines: number): string[] {
  const words = text.split(/\s+/).filter((w) => w !== '');
  const out: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur === '' ? w : `${cur} ${w}`;
    if (next.length <= maxChars) cur = next;
    else {
      if (cur !== '') out.push(cur);
      cur = w;
    }
  }
  if (cur !== '') out.push(cur);
  if (out.length <= lines) return out.map((l) => (l.length > maxChars ? `${l.slice(0, maxChars - 1)}…` : l));
  const kept = out.slice(0, lines);
  const last = kept[lines - 1] ?? '';
  kept[lines - 1] = `${last.slice(0, Math.max(0, maxChars - 1))}…`;
  return kept;
}

export interface DiagramProps {
  design: Design;
  /** Per-component results from check().atPeak, or null when the design cannot be evaluated yet. */
  evals: ReadonlyArray<ComponentEval> | null;
  headroom: number;
  /** The component that saturates first as load rises ("where it breaks"). */
  breaksFirst: string | null;
  caption: string;
}

export function nodeState(e: ComponentEval | undefined, entry: string, headroom: number): NodeState {
  if (e === undefined) return 'unknown';
  if (e.id === entry && e.kind === 'client') return 'source';
  if (e.rps === 0) return 'idle';
  if (e.saturated) return 'saturated';
  if (e.utilisation > headroom) return 'at-risk';
  return 'ok';
}

export function Diagram({ design, evals, headroom, breaksFirst, caption }: DiagramProps) {
  const titleId = useId();
  const arrowId = useId().replace(/:/g, '');
  const box = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(640);
  useEffect(() => {
    const el = box.current;
    if (el === null || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setAvail(Math.round(e?.contentRect.width ?? 640)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { layers, unreached } = layerDesign(design);
  const widest = Math.max(1, ...layers.map((l) => l.length));
  const nodeW = Math.max(MIN_NODE, Math.min(MAX_NODE, Math.floor((avail - 2 * PAD - (widest - 1) * GAP_X) / widest)));
  const W = Math.max(avail, 2 * PAD + widest * nodeW + (widest - 1) * GAP_X);
  const top = PAD + 20;
  const H = top + layers.length * NODE_H + Math.max(0, layers.length - 1) * GAP_Y + PAD;
  const pos = new Map<string, { x: number; y: number }>();
  layers.forEach((layer, li) => {
    const rowW = layer.length * nodeW + (layer.length - 1) * GAP_X;
    const x0 = (W - rowW) / 2;
    layer.forEach((id, i) => pos.set(id, { x: x0 + i * (nodeW + GAP_X), y: top + li * (NODE_H + GAP_Y) }));
  });
  const byId = new Map(design.components.map((c) => [c.id, c]));
  const evalById = new Map((evals ?? []).map((e) => [e.id, e]));
  const maxChars = Math.max(8, Math.floor((nodeW - 16) / CHAR_W));
  const unreachedY = unreached.length > 0 ? pos.get(unreached[0] ?? '')?.y : undefined;

  if (design.components.length === 0) return null;

  return (
    <figure className="sdc-diagram">
      <figcaption id={titleId} className="sdc-diagram__caption">
        {caption}
      </figcaption>
      <div ref={box} className="sdc-diagram__box" role="region" aria-label="Diagram (scrolls sideways when wider than the screen)" tabIndex={0}>
        <svg className="sdc-diagram__svg" width={W} height={H} viewBox={`0 0 ${String(W)} ${String(H)}`} role="img" aria-labelledby={titleId}>
          <defs>
            <marker id={arrowId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 Z" className="sdc-diagram__arrow" />
            </marker>
          </defs>
          {unreachedY !== undefined && (
            <text className="sdc-diagram__note" x={PAD} y={unreachedY - 10}>
              Not reached from the entry
            </text>
          )}
          {design.links.map((l, i) => {
            const a = pos.get(l.from);
            const b = pos.get(l.to);
            if (a === undefined || b === undefined || l.from === l.to) return null;
            const x1 = a.x + nodeW / 2;
            const y1 = a.y + NODE_H;
            const x2 = b.x + nodeW / 2;
            const up = b.y <= a.y;
            const y2 = up ? b.y + NODE_H : b.y;
            const bend = up ? -GAP_Y : GAP_Y / 2;
            const d = `M ${String(x1)} ${String(y1)} C ${String(x1)} ${String(y1 + Math.abs(bend))}, ${String(x2)} ${String(y2 + (up ? GAP_Y / 2 : -bend))}, ${String(x2)} ${String(y2)}`;
            const share = l.share ?? 1;
            const words = [share < 1 ? `${String(Math.round(share * 1000) / 10)}%` : '', l.async === true ? 'async' : ''].filter((w) => w !== '').join(' · ');
            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;
            return (
              <g key={`${l.from}>${l.to}>${String(i)}`} className="sdc-diagram__edge" data-async={l.async === true}>
                <path d={d} markerEnd={`url(#${arrowId})`} />
                {words !== '' && (
                  <>
                    <rect className="sdc-diagram__edge-bg" x={mx - words.length * 3.4 - 4} y={my - 9} width={words.length * 6.8 + 8} height={18} rx={3} />
                    <text className="sdc-diagram__edge-label" x={mx} y={my} dy="0.32em" textAnchor="middle">
                      {words}
                    </text>
                  </>
                )}
              </g>
            );
          })}
          {design.components.map((c) => {
            const p = pos.get(c.id);
            if (p === undefined) return null;
            const e = evalById.get(c.id);
            const state = evals === null ? 'unknown' : nodeState(e, design.entry, headroom);
            const lines = wrap(c.label === '' ? c.id : c.label, maxChars, 2);
            const status = stateText(state, e);
            return (
              <g key={c.id} className="sdc-node" data-state={state} data-component={c.id} transform={`translate(${String(p.x)} ${String(p.y)})`}>
                <title>{`${c.label} (${c.kind}): ${status}`}</title>
                {breaksFirst === c.id && (
                  <text className="sdc-node__breaks" x={0} y={-8}>
                    Breaks first
                  </text>
                )}
                <rect className="sdc-node__box" width={nodeW} height={NODE_H} rx={6} />
                {lines.map((ln, i) => (
                  <text key={i} className="sdc-node__label" x={8} y={18 + i * 16}>
                    {ln}
                  </text>
                ))}
                <text className="sdc-node__kind" x={8} y={52}>
                  {`${byId.get(c.id)?.kind ?? c.kind} × ${String(c.replicas)}`}
                </text>
                <g transform="translate(8 62)">
                  <StateMark state={state} size={14} />
                </g>
                <text className="sdc-node__state" x={28} y={74}>
                  {status}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </figure>
  );
}
