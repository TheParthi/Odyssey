/**
 * The ground behind the headline: Batcher's odd-even merge sorting network for sixteen inputs,
 * drawn from its own construction. Sixteen wires run left to right; every vertical link is one
 * compare-and-swap, and the links are worked out below by the algorithm, not placed by hand.
 * It is the same line language as the smaller network further down the page (SortNet), at the
 * scale of the page. Still, and hidden from assistive technology: it is ground, not content.
 */
const N = 16;

/** The network, as layers of comparators that can run at the same time. */
function batcher(): ReadonlyArray<ReadonlyArray<readonly [number, number]>> {
  const layers: Array<Array<readonly [number, number]>> = [];
  for (let p = 1; p < N; p *= 2) {
    for (let k = p; k >= 1; k = Math.floor(k / 2)) {
      const layer: Array<readonly [number, number]> = [];
      for (let j = k % p; j <= N - 1 - k; j += 2 * k) {
        for (let i = 0; i <= Math.min(k - 1, N - j - k - 1); i++) {
          if (Math.floor((i + j) / (2 * p)) === Math.floor((i + j + k) / (2 * p))) layer.push([i + j, i + j + k]);
        }
      }
      layers.push(layer);
    }
  }
  return layers;
}

const LAYERS = batcher();
const W = 1600;
const H = 720;
const GAP = H / (N + 1);

export function HeroField() {
  const y = (w: number) => GAP * (w + 1);
  const band = W / LAYERS.length;
  let count = 0;
  return (
    <svg className="field" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      {Array.from({ length: N }, (_, w) => (
        <line key={w} x1={0} x2={W} y1={y(w)} y2={y(w)} />
      ))}
      {LAYERS.map((layer, li) =>
        layer.map(([a, b], k) => {
          // Links in one layer that would overlap are stepped apart, as a network is usually drawn.
          const x = band * li + band * 0.18 + ((a % (b - a)) * band * 0.64) / Math.max(1, b - a);
          count += 1;
          return (
            <g key={`${li}-${k}`}>
              <line x1={x} x2={x} y1={y(a)} y2={y(b)} />
              <circle cx={x} cy={y(a)} r={2.5} />
              <circle cx={x} cy={y(b)} r={2.5} />
              {count % 7 === 0 && (
                <text x={x + 5} y={y(a) - 5}>
                  {String(count).padStart(2, '0')}
                </text>
              )}
            </g>
          );
        }),
      )}
    </svg>
  );
}
