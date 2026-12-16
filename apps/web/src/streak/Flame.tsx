import './Flame.css';

const OUTER = 'M55 5C60 25 89 40 89 73c0 25-17 42-39 42S11 98 11 74c0-19 8-33 17-44 3 9 7 14 13 16C38 29 43 14 55 5Z';
const INNER = 'M53 42c4 13 21 22 21 41 0 14-10 24-24 24S26 97 26 84c0-10 5-18 11-24 3 5 6 8 10 9-1-10 1-19 6-27Z';
const CORE = 'M50 73c4 7 11 12 11 20 0 7-5 12-11 12s-11-5-11-12c0-8 7-13 11-20Z';

/** The streak's fire: lit once a problem has been solved today, grey embers until then. Words beside it always say the same. */
export function Flame({ lit, size = 20 }: { lit: boolean; size?: number }) {
  return (
    <svg className="flame" data-lit={lit || undefined} viewBox="0 0 100 120" width={(size * 100) / 120} height={size} aria-hidden="true" focusable="false">
      <path className="flame__outer" d={OUTER} />
      <path className="flame__inner" d={INNER} />
      <path className="flame__core" d={CORE} />
    </svg>
  );
}
