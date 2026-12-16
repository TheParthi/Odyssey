import type { ReactNode } from 'react';

/**
 * The picture on a studio's card: a small schematic of what that studio is about, drawn here in
 * SVG. Each is decoration for a sighted reader (the card's title and line say the same thing in
 * words), so it is hidden from assistive technology.
 *
 * Colour comes from classes (StudioIndex.css), which read the studio's own accent:
 *   a-line   an accent stroke          a-soft   a soft accent fill with an accent edge
 *   a-fill   a solid accent fill       a-box    a neutral box
 *   a-rule   a quiet neutral stroke    a-ink / a-dim / a-on   text
 *   a-bar    a quiet neutral bar       a-plus / a-minus       a diff's added and removed lines
 */
export type ArtName = 'sql' | 'dsa' | 'programming' | 'system-design' | 'lld' | 'engineering';

const T = { fontSize: 9, fontFamily: 'var(--f-mono)' } as const;

function Frame({ children }: { children: ReactNode }) {
  return (
    <svg className="art" viewBox="0 0 320 148" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/** Rows of a table passing a filter: two of five come out the other side. */
function Sql() {
  const rows = [0, 1, 2, 3, 4];
  const pass = new Set([1, 3]);
  return (
    <Frame>
      {rows.map((r) => (
        <g key={r}>
          <rect className={pass.has(r) ? 'a-soft' : 'a-box'} x="24" y={22 + r * 22} width="96" height="16" rx="3" />
          <rect className={pass.has(r) ? 'a-fill' : 'a-bar'} x="30" y={28 + r * 22} width={[34, 46, 28, 40, 36][r]} height="4" rx="2" />
          <rect className="a-bar" x="84" y={28 + r * 22} width="28" height="4" rx="2" />
        </g>
      ))}
      <path className="a-line" d="M120 52 H150 M120 96 H150" />
      <path className="a-soft" d="M150 34 H196 L182 70 V112 H164 V70 Z" />
      <text className="a-ink" x="173" y="52" textAnchor="middle" {...T}>
        WHERE
      </text>
      <path className="a-line a-draw" d="M182 84 H212 M182 100 H212" />
      {[0, 1].map((r) => (
        <g key={r}>
          <rect className="a-soft" x="212" y={66 + r * 22} width="84" height="16" rx="3" />
          <rect className="a-fill" x="218" y={72 + r * 22} width={[46, 40][r]} height="4" rx="2" />
          <rect className="a-bar" x="270" y={72 + r * 22} width="20" height="4" rx="2" />
        </g>
      ))}
    </Frame>
  );
}

/** A tree with one path walked, and the array it is stored in with two pointers under it. */
function Dsa() {
  const nodes: ReadonlyArray<readonly [number, number, string, boolean]> = [
    [160, 22, '8', true],
    [108, 54, '3', true],
    [212, 54, '10', false],
    [80, 86, '1', false],
    [136, 86, '6', true],
    [240, 86, '14', false],
  ];
  const edges: ReadonlyArray<readonly [number, number, boolean]> = [
    [0, 1, true],
    [0, 2, false],
    [1, 3, false],
    [1, 4, true],
    [2, 5, false],
  ];
  return (
    <Frame>
      {edges.map(([a, b, on]) => (
        <line key={`${String(a)}-${String(b)}`} className={on ? 'a-line a-draw' : 'a-rule'} x1={nodes[a]![0]} y1={nodes[a]![1]} x2={nodes[b]![0]} y2={nodes[b]![1]} />
      ))}
      {nodes.map(([x, y, v, on]) => (
        <g key={v}>
          <circle className={on ? 'a-fill' : 'a-box'} cx={x} cy={y} r="11" />
          <text className={on ? 'a-on' : 'a-ink'} x={x} y={y + 3} textAnchor="middle" {...T}>
            {v}
          </text>
        </g>
      ))}
      {['1', '3', '6', '8', '10', '14'].map((v, i) => (
        <g key={v}>
          <rect className={i === 2 ? 'a-soft' : 'a-box'} x={86 + i * 25} y="112" width="23" height="18" rx="3" />
          <text className="a-ink" x={97.5 + i * 25} y="124" textAnchor="middle" {...T}>
            {v}
          </text>
        </g>
      ))}
      <path className="a-line" d="M147.5 144 V134 M144 138 L147.5 134 L151 138" />
    </Frame>
  );
}

/** A line of code running, and the variables it changed. */
function Programming() {
  return (
    <Frame>
      <rect className="a-box" x="20" y="22" width="150" height="104" rx="6" />
      {[0, 1, 2, 3, 4].map((r) => (
        <g key={r}>
          {r === 2 && <rect className="a-soft" x="21" y="66" width="148" height="18" />}
          <rect className="a-bar" x="30" y={38 + r * 18} width="6" height="4" rx="2" />
          <rect className={r === 2 ? 'a-fill' : 'a-bar'} x={r === 0 || r === 4 ? 44 : 54} y={38 + r * 18} width={[70, 54, 84, 46, 22][r]} height="4" rx="2" />
        </g>
      ))}
      <path className="a-line a-draw" d="M170 75 H204 M198 70 L204 75 L198 80" />
      <rect className="a-box" x="206" y="40" width="94" height="70" rx="6" />
      <line className="a-rule" x1="206" y1="63" x2="300" y2="63" />
      <line className="a-rule" x1="206" y1="86" x2="300" y2="86" />
      {(
        [
          ['i', '2', false],
          ['total', '7', true],
          ['done', 'false', false],
        ] as const
      ).map(([name, value, on], r) => (
        <g key={name}>
          {on && <rect className="a-soft" x="207" y="64" width="92" height="22" />}
          <text className="a-dim" x="216" y={55 + r * 23} {...T}>
            {name}
          </text>
          <text className={on ? 'a-ink a-strong' : 'a-ink'} x="290" y={55 + r * 23} textAnchor="end" {...T}>
            {value}
          </text>
        </g>
      ))}
    </Frame>
  );
}

/** Clients, a load balancer, three servers, a cache and a database. */
function SystemDesign() {
  return (
    <Frame>
      <path className="a-rule" d="M56 50 H96 M56 98 H96 M132 74 H166 M132 74 L166 38 M132 74 L166 110 M206 38 H246 M206 74 L246 50 M206 110 H246" />
      <path className="a-line a-draw" d="M56 50 L96 70 M132 74 H166 M206 74 L246 106" />
      {[38, 86].map((y) => (
        <g key={y}>
          <rect className="a-box" x="24" y={y} width="32" height="22" rx="3" />
          <rect className="a-bar" x="30" y={y + 26} width="20" height="3" rx="1.5" />
        </g>
      ))}
      <rect className="a-soft" x="96" y="56" width="36" height="36" rx="8" />
      <path className="a-line" d="M106 74 H122 M116 68 L122 74 L116 80" />
      {[26, 62, 98].map((y, i) => (
        <g key={y}>
          <rect className={i === 1 ? 'a-soft' : 'a-box'} x="166" y={y} width="40" height="24" rx="4" />
          <circle className={i === 1 ? 'a-fill' : 'a-bar'} cx="175" cy={y + 12} r="2.5" />
          <rect className="a-bar" x="182" y={y + 10} width="16" height="4" rx="2" />
        </g>
      ))}
      <rect className="a-box" x="246" y="28" width="50" height="26" rx="13" />
      <text className="a-dim" x="271" y="44" textAnchor="middle" {...T}>
        cache
      </text>
      <path className="a-soft" d="M246 94 a25 7 0 0 1 50 0 v24 a25 7 0 0 1 -50 0 Z" />
      <path className="a-line" d="M246 94 a25 7 0 0 0 50 0" />
      <text className="a-ink" x="271" y="116" textAnchor="middle" {...T}>
        db
      </text>
    </Frame>
  );
}

/** Three classes: one interface, one that implements it, one that uses it. */
function Lld() {
  const box = (x: number, y: number, name: string, lines: ReadonlyArray<number>, on: boolean) => (
    <g>
      <rect className={on ? 'a-soft' : 'a-box'} x={x} y={y} width="92" height={22 + lines.length * 12 + 6} rx="5" />
      <line className={on ? 'a-line' : 'a-rule'} x1={x} y1={y + 20} x2={x + 92} y2={y + 20} />
      <text className="a-ink" x={x + 46} y={y + 13} textAnchor="middle" {...T}>
        {name}
      </text>
      {lines.map((w, i) => (
        <rect key={i} className="a-bar" x={x + 10} y={y + 28 + i * 12} width={w} height="4" rx="2" />
      ))}
    </g>
  );
  return (
    <Frame>
      <path className="a-line a-draw" d="M160 62 V84 M160 84 H74 V92 M160 84 H246 V92" strokeDasharray="4 3" />
      <path className="a-soft" d="M160 54 L154 64 H166 Z" />
      {box(114, 12, 'Payment', [52, 36], true)}
      {box(28, 92, 'Card', [44, 58], false)}
      {box(200, 92, 'Wallet', [60, 40], false)}
    </Frame>
  );
}

/** A reviewed change: lines removed, lines added, and a comment on one of them. */
function Engineering() {
  const rows: ReadonlyArray<readonly [' ' | '-' | '+', number]> = [
    [' ', 92],
    ['-', 120],
    ['-', 70],
    ['+', 104],
    ['+', 132],
    [' ', 58],
  ];
  return (
    <Frame>
      <rect className="a-box" x="20" y="16" width="200" height="116" rx="6" />
      {rows.map(([kind, w], r) => (
        <g key={r}>
          {kind !== ' ' && <rect className={kind === '+' ? 'a-plus' : 'a-minus'} x="21" y={24 + r * 17} width="198" height="17" />}
          <text className={kind === '+' ? 'a-plus-ink' : kind === '-' ? 'a-minus-ink' : 'a-dim'} x="32" y={36 + r * 17} textAnchor="middle" {...T}>
            {kind}
          </text>
          <rect className="a-bar" x="44" y={30 + r * 17} width={w} height="4" rx="2" />
        </g>
      ))}
      <path className="a-line a-draw" d="M220 84 H238" />
      <rect className="a-soft" x="238" y="62" width="62" height="44" rx="8" />
      <rect className="a-bar" x="248" y="74" width="42" height="4" rx="2" />
      <rect className="a-bar" x="248" y="84" width="28" height="4" rx="2" />
      <circle className="a-fill" cx="290" cy="106" r="9" />
      <path className="a-tick" d="M285.5 106 L288.8 109.2 L294.5 103" />
    </Frame>
  );
}

const ART: Record<ArtName, () => ReactNode> = { sql: Sql, dsa: Dsa, programming: Programming, 'system-design': SystemDesign, lld: Lld, engineering: Engineering };

export function StudioArt({ name }: { name: ArtName }) {
  const Draw = ART[name];
  return <Draw />;
}
