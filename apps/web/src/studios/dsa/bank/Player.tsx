import { Button } from '@odyssey/ui';
import { useEffect, useId, useState } from 'react';

export const SPEEDS = [
  { ms: 1600, label: '0.5×' },
  { ms: 800, label: '1×' },
  { ms: 400, label: '2×' },
  { ms: 200, label: '4×' },
] as const;

/**
 * Step controls for a recorded trace.
 *
 * Every control moves an index into the recorded steps — including "back", which is a seek,
 * never an undo — so forward and backward cannot disagree. Play advances on a timer and stops
 * at the last step; it stops, rather than looping, so the final state stays on screen.
 */
export function Player({
  count,
  index,
  onSeek,
}: {
  count: number;
  index: number;
  onSeek: (next: number) => void;
}) {
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const sliderId = useId();
  const last = Math.max(0, count - 1);
  const ms = SPEEDS[speed]?.ms ?? 800;

  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => onSeek(index + 1), ms);
    return () => clearTimeout(t);
  }, [playing, index, last, ms, onSeek]);

  const go = (n: number) => onSeek(Math.min(last, Math.max(0, n)));

  return (
    <div
      className="bplayer"
      role="group"
      aria-label="Step controls"
      onKeyDown={(e) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          go(index + 1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          go(index - 1);
        }
      }}
    >
      <div className="bplayer__buttons">
        <Button variant="quiet" onClick={() => { setPlaying(false); go(0); }} disabled={index === 0} aria-label="Reset to the first step">
          Reset
        </Button>
        <Button variant="quiet" onClick={() => { setPlaying(false); go(index - 1); }} disabled={index === 0} aria-label="Previous step">
          Previous
        </Button>
        <Button
          variant="primary"
          onClick={() => {
            if (index >= last) go(0);
            setPlaying((p) => !p);
          }}
          disabled={count <= 1}
          aria-pressed={playing}
        >
          {playing ? 'Pause' : index >= last && count > 1 ? 'Replay' : 'Play'}
        </Button>
        <Button variant="quiet" onClick={() => { setPlaying(false); go(index + 1); }} disabled={index >= last} aria-label="Next step">
          Next
        </Button>
        <Button variant="quiet" onClick={() => { setPlaying(false); go(last); }} disabled={index >= last} aria-label="Jump to the last step">
          Last
        </Button>
      </div>
      <div className="bplayer__seek">
        <label htmlFor={sliderId} className="bplayer__count">
          Step <strong>{count === 0 ? 0 : index + 1}</strong> of {count}
        </label>
        <input
          id={sliderId}
          className="bplayer__slider"
          type="range"
          min={0}
          max={last}
          value={index}
          onChange={(e) => {
            setPlaying(false);
            go(Number(e.target.value));
          }}
        />
        <label className="bplayer__speed">
          Speed
          <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
            {SPEEDS.map((s, i) => (
              <option key={s.label} value={i}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
