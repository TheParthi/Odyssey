import { useEffect, useRef, useState } from 'react';
import './SortNet.css';

/**
 * The page's line motif: a sorting network, drawn to scale from its own definition.
 *
 * Six wires carry six numbers from left to right. Each vertical link compares the two wires it
 * joins and swaps them if they are out of order. These twelve comparisons, in this order, sort
 * any six numbers (it is the smallest network that does), so the picture is a fact about sorting
 * and the labels on it are counts of what is drawn.
 */
const LAYERS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[0, 5], [1, 3], [2, 4]],
  [[1, 2], [3, 4]],
  [[0, 3], [2, 5]],
  [[0, 1], [2, 3], [4, 5]],
  [[1, 2], [3, 4]],
];
const WIRES = 6;
const INPUT = [5, 2, 9, 1, 5, 6];

/** The numbers on the wires after every layer, worked out by running the network. */
function run(): ReadonlyArray<ReadonlyArray<number>> {
  const states = [INPUT];
  let now = INPUT;
  for (const layer of LAYERS) {
    const next = [...now];
    for (const [a, b] of layer) {
      const x = next[a] as number;
      const y = next[b] as number;
      if (x > y) {
        next[a] = y;
        next[b] = x;
      }
    }
    states.push(next);
    now = next;
  }
  return states;
}

const W = 1200;
const H = 260;
const TOP = 40;
const GAP = 36;
const LEFT = 90;
const RIGHT = W - 90;

export function SortNet() {
  const states = run();
  const comparators = LAYERS.reduce((n, l) => n + l.length, 0);
  const y = (wire: number) => TOP + wire * GAP;
  const band = (RIGHT - LEFT) / LAYERS.length;
  let drawn = 0;
  // On a phone the figure slides sideways. While it does, it is a named tab stop so the arrow
  // keys can slide it; at widths where the drawing fits, it is not in the tab order at all.
  const figure = useRef<HTMLElement | null>(null);
  const [slides, setSlides] = useState(false);
  useEffect(() => {
    const el = figure.current;
    if (el === null) return;
    const measure = () => setSlides(el.scrollWidth > el.clientWidth + 1);
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  return (
    <figure className="net" ref={figure} tabIndex={slides ? 0 : undefined} aria-label={slides ? 'Sorting network diagram. It is wider than the screen: slide it sideways.' : undefined}>
      <svg className="net__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A sorting network: ${WIRES} wires and ${comparators} comparisons in ${LAYERS.length} layers. The numbers ${INPUT.join(', ')} go in on the left and come out in order on the right.`}>
        {Array.from({ length: WIRES }, (_, w) => (
          <g key={w}>
            <line className="net__wire" x1={LEFT} x2={RIGHT} y1={y(w)} y2={y(w)} />
            <text className="net__num" x={LEFT - 18} y={y(w) + 4} textAnchor="end">
              {INPUT[w]}
            </text>
            <text className="net__num net__num--out" x={RIGHT + 18} y={y(w) + 4}>
              {states[states.length - 1]?.[w]}
            </text>
            <text className="net__idx" x={24} y={y(w) + 4}>
              {String(w).padStart(2, '0')}
            </text>
          </g>
        ))}
        {LAYERS.map((layer, li) =>
          layer.map(([a, b], k) => {
            const x = LEFT + band * li + (band / (layer.length + 1)) * (k + 1);
            const before = states[li] as ReadonlyArray<number>;
            const swapped = (before[a] as number) > (before[b] as number);
            drawn += 1;
            return (
              <g key={`${li}-${k}`} className="net__cmp" data-swap={swapped || undefined}>
                <line x1={x} x2={x} y1={y(a)} y2={y(b)} />
                <circle cx={x} cy={y(a)} r={4} />
                <circle cx={x} cy={y(b)} r={4} />
                <text className="net__idx" x={x + 8} y={y(a) - 8}>
                  {String(drawn).padStart(2, '0')}
                </text>
              </g>
            );
          }),
        )}
        {LAYERS.map((_, li) => (
          <text key={li} className="net__idx" x={LEFT + band * li + band / 2} y={H - 8} textAnchor="middle">
            layer {li + 1}
          </text>
        ))}
      </svg>
      <figcaption className="net__cap">
        <span>fig. 2</span> A sorting network. {WIRES} wires, {comparators} comparisons, {LAYERS.length} layers: any six numbers that go in on the left come out in order on the right. The filled links are the ones that swapped for this input.
      </figcaption>
    </figure>
  );
}
