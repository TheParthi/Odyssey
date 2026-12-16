import type { GrowthPoint } from '@odyssey/engine-dsa/algo';
import { useEffect, useId, useRef, useState } from 'react';

/**
 * Counted steps against input size, on log–log axes, for the learner's code and the problem's
 * brute-force and optimal listings. One y axis (steps) for all three, because they are the same
 * measure counted the same way.
 *
 * Identity never rests on colour alone: each series has its own marker shape and a direct
 * label at its last point, there is a legend, and the same numbers are in the table below the
 * chart (the light-theme brute and optimal colours are under 3:1 on the surface, so the table
 * and labels are required, not decoration).
 */

type Key = 'learner' | 'brute' | 'optimal';
const SERIES: ReadonlyArray<{ key: Key; label: string; token: string }> = [
  { key: 'learner', label: 'Your code', token: 'var(--c-series-yours)' },
  { key: 'brute', label: 'Brute force', token: 'var(--c-series-brute)' },
  { key: 'optimal', label: 'Optimal', token: 'var(--c-series-optimal)' },
];

/** The drawing is as wide as its container (so text stays at its real size on a phone), within these bounds. */
const MIN_W = 300;
const MAX_W = 704;
const H = 300;
const PAD = { l: 64, r: 96, t: 16, b: 44 };

function marker(key: Key, x: number, y: number) {
  if (key === 'learner') return <circle cx={x} cy={y} r={4.5} />;
  if (key === 'brute') return <rect x={x - 4} y={y - 4} width={8} height={8} rx={1} />;
  return <path d={`M ${String(x)} ${String(y - 5.5)} L ${String(x + 5)} ${String(y + 3.5)} L ${String(x - 5)} ${String(y + 3.5)} Z`} />;
}

const fmt = (n: number): string => n.toLocaleString('en');

/** End labels closer than this many units are pushed apart, so two series that end together stay readable. */
const LABEL_GAP = 14;

function spreadLabels(ys: ReadonlyArray<{ key: Key; y: number }>): Map<Key, number> {
  const sorted = [...ys].sort((a, b) => a.y - b.y);
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const cur = sorted[i];
    if (prev !== undefined && cur !== undefined && cur.y - prev.y < LABEL_GAP) sorted[i] = { ...cur, y: prev.y + LABEL_GAP };
  }
  return new Map(sorted.map((x) => [x.key, x.y]));
}

export function GrowthChart({ points }: { points: ReadonlyArray<GrowthPoint> }) {
  const titleId = useId();
  const [hover, setHover] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(560);
  useEffect(() => {
    const el = box.current;
    if (el === null || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => {
      const w = e?.contentRect.width ?? 560;
      setW(Math.max(MIN_W, Math.min(MAX_W, Math.round(w))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const sizes = points.map((p) => p.size);
  const values = points.flatMap((p) => [p.learner, p.brute, p.optimal]).filter((v): v is number => v !== null && v > 0);
  if (sizes.length === 0 || values.length === 0) return null;
  const lx = (n: number) => Math.log10(Math.max(1, n));
  const [x0, x1] = [lx(Math.min(...sizes)), lx(Math.max(...sizes))];
  const [y0, y1] = [Math.floor(lx(Math.min(...values))), Math.ceil(lx(Math.max(...values)))];
  const sx = (n: number) => PAD.l + ((lx(n) - x0) / Math.max(1e-9, x1 - x0)) * (W - PAD.l - PAD.r);
  const sy = (n: number) => H - PAD.b - ((lx(n) - y0) / Math.max(1e-9, y1 - y0)) * (H - PAD.t - PAD.b);
  const yTicks = Array.from({ length: y1 - y0 + 1 }, (_, i) => 10 ** (y0 + i));
  // Size labels at least 36 units apart, so they never collide however narrow the chart is.
  const xTicks = sizes.reduce<number[]>((kept, n) => {
    const prev = kept[kept.length - 1];
    return prev === undefined || sx(n) - sx(prev) >= 36 ? [...kept, n] : kept;
  }, []);
  const hovered = hover === null ? undefined : points[hover];
  const series = SERIES.map((s) => ({
    ...s,
    pts: points.flatMap((p) => {
      const v = p[s.key];
      return v === null || v <= 0 ? [] : [[sx(p.size), sy(v)] as const];
    }),
  }));
  const labelY = spreadLabels(series.flatMap((s) => (s.pts.length === 0 ? [] : [{ key: s.key, y: s.pts[s.pts.length - 1]?.[1] ?? 0 }])));
  // Your code is drawn last, on top: when it matches a reference exactly, its markers stay visible.
  const drawOrder = [...series.slice(1), series[0]].filter((s) => s !== undefined);

  return (
    <figure className="bgrowth">
      <figcaption id={titleId} className="bgrowth__title">
        Counted steps as the input grows (both axes logarithmic)
      </figcaption>
      <ul className="bgrowth__legend" aria-label="Series">
        {SERIES.map((s) => (
          <li key={s.key}>
            <svg width="14" height="14" viewBox="-7 -7 14 14" aria-hidden="true" style={{ fill: s.token }}>
              {marker(s.key, 0, 0)}
            </svg>{' '}
            {s.label}
          </li>
        ))}
      </ul>
      <div ref={box} className="bgrowth__box">
      <svg className="bgrowth__svg" width={W} height={H} viewBox={`0 0 ${String(W)} ${String(H)}`} role="img" aria-labelledby={titleId} onMouseLeave={() => setHover(null)}>
        {yTicks.map((t) => (
          <g key={t} className="bgrowth__grid">
            <line x1={PAD.l} x2={W - PAD.r} y1={sy(t)} y2={sy(t)} />
            <text x={PAD.l - 8} y={sy(t)} dy="0.32em" textAnchor="end">
              {fmt(t)}
            </text>
          </g>
        ))}
        {xTicks.map((n) => (
          <text key={n} className="bgrowth__tick" x={sx(n)} y={H - PAD.b + 18} textAnchor="middle">
            {fmt(n)}
          </text>
        ))}
        <text className="bgrowth__axis" x={(PAD.l + W - PAD.r) / 2} y={H - 6} textAnchor="middle">
          Input size n
        </text>
        <text className="bgrowth__axis" transform={`translate(14 ${String((PAD.t + H - PAD.b) / 2)}) rotate(-90)`} textAnchor="middle">
          Steps (median)
        </text>
        {drawOrder.map((s) => {
          const last = s.pts[s.pts.length - 1];
          if (last === undefined) return null;
          return (
            <g key={s.key} style={{ stroke: s.token, fill: s.token }}>
              <polyline className="bgrowth__line" data-series={s.key} points={s.pts.map(([x, y]) => `${String(x)},${String(y)}`).join(' ')} />
              <g className="bgrowth__marks">{s.pts.map(([x, y], i) => <g key={i}>{marker(s.key, x, y)}</g>)}</g>
              <text className="bgrowth__label" x={last[0] + 9} y={labelY.get(s.key) ?? last[1]} dy="0.32em">
                {s.label}
              </text>
            </g>
          );
        })}
        {hovered !== undefined && <line className="bgrowth__cross" x1={sx(hovered.size)} x2={sx(hovered.size)} y1={PAD.t} y2={H - PAD.b} />}
        {points.map((p, i) => {
          const left = i === 0 ? PAD.l : (sx(p.size) + sx(points[i - 1]?.size ?? p.size)) / 2;
          const right = i === points.length - 1 ? W - PAD.r : (sx(p.size) + sx(points[i + 1]?.size ?? p.size)) / 2;
          return <rect key={p.size} className="bgrowth__hit" x={left} y={PAD.t} width={Math.max(1, right - left)} height={H - PAD.t - PAD.b} onMouseEnter={() => setHover(i)} />;
        })}
      </svg>
      </div>
      <p className="bgrowth__readout" aria-live="polite">
        {hovered === undefined
          ? 'Point at the chart to read one size; every number is also in the table.'
          : `n = ${fmt(hovered.size)}: your code ${hovered.learner === null ? 'did not finish' : fmt(hovered.learner)}, brute force ${hovered.brute === null ? 'did not finish' : fmt(hovered.brute)}, optimal ${fmt(hovered.optimal)} steps (median of ${String(hovered.samples)} input${hovered.samples === 1 ? '' : 's'}).`}
      </p>
      <div className="bgrowth__scroll">
      <table className="bgrowth__table">
        <caption>The measured points</caption>
        <thead>
          <tr>
            <th scope="col">n</th>
            <th scope="col">Your code</th>
            <th scope="col">Brute force</th>
            <th scope="col">Optimal</th>
            <th scope="col">Inputs</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.size}>
              <th scope="row">{fmt(p.size)}</th>
              <td>{p.learner === null ? 'did not finish' : fmt(p.learner)}</td>
              <td>{p.brute === null ? 'did not finish' : fmt(p.brute)}</td>
              <td>{fmt(p.optimal)}</td>
              <td>{p.samples}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </figure>
  );
}
