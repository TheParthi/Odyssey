import { check, inject, type CheckResult, type Component, type ComponentEval, type ComponentKind, type Design, type Link, type Targets, type Validation, type Verdict } from '@odyssey/engine-sysdesign';
import { Button, ProvenanceMark } from '@odyssey/ui';
import { useEffect, useId, useMemo, useRef, useState, type PointerEvent as Pointer } from 'react';
import { coach, copiesFor } from './coach.js';
import { nodeState } from './Diagram.js';
import { removeComponent, removeLink, updateComponent, updateLink } from './edit.js';
import { NumField, TextField } from './fields.js';
import { layerDesign } from './layout.js';
import { StateMark, type NodeState } from './marks.js';
import { PartPicture } from './PartPicture.js';
import { closesLoop, join, nameOf, PALETTE, PART, putPart, setHitRate, type At } from './parts.js';
import { fmt, ms, nines, pct } from './verdicts.js';

/**
 * The design studio: a board the learner builds a system on. Parts are put on it, moved, joined
 * and removed; traffic is sent through, and what breaks shows on the part that broke. Everything
 * a pointer can do is also a button, so the keyboard and a phone can do it too.
 */

const NODE_W = 116;
const PIC_H = 72;
const NODE_H = 148;
const COL = 168;
const ROW = 164;
const PAD = 20;
const SURGES = [1, 2, 5, 10] as const;

type Places = Readonly<Record<string, At>>;
type Picked = { readonly kind: 'part'; readonly id: string } | { readonly kind: 'link'; readonly from: string; readonly to: string } | null;

/** Where every part stands: where the learner put it, else in columns from the users to the right. */
export function positions(design: Design, at: Places): Map<string, At> {
  const { layers } = layerDesign(design);
  const tallest = Math.max(1, ...layers.map((l) => l.length));
  const out = new Map<string, At>();
  layers.forEach((layer, x) => layer.forEach((id, i) => out.set(id, at[id] ?? { x: PAD + x * COL, y: PAD + ((tallest - layer.length) / 2 + i) * ROW })));
  return out;
}

const GOAL: Readonly<Record<Verdict['target'], string>> = {
  capacity: 'Carries the traffic',
  latency: 'Fast enough',
  'component-latency': 'Each part fast enough',
  availability: 'Stays up',
  cost: 'Within budget',
  capability: 'Has every part it needs',
  backlog: 'Queue keeps up',
  reliability: 'No part stands alone',
};
const ANSWER: Readonly<Record<Verdict['status'], string>> = { met: 'Yes', 'at-risk': 'Only just', 'not-met': 'No' };
const copiesText = (n: number) => `${fmt(n)} ${n === 1 ? 'copy' : 'copies'}`;

function says(state: NodeState, busy: number, rps: number): string {
  switch (state) {
    case 'ok':
      return `Fine, ${pct(busy, 0)} busy`;
    case 'at-risk':
      return `Nearly full, ${pct(busy, 0)}`;
    case 'saturated':
      return `Overloaded, ${pct(busy, 0)}`;
    case 'idle':
      return 'Nothing reaches it';
    case 'source':
      return `${fmt(rps)} a second`;
    case 'unknown':
      return '';
  }
}

const curve = (a: At, b: At) => {
  const bend = Math.max(36, Math.abs(b.x - a.x) / 2);
  return `M ${String(a.x)} ${String(a.y)} C ${String(a.x + bend)} ${String(a.y)}, ${String(b.x - bend)} ${String(b.y)}, ${String(b.x)} ${String(b.y)}`;
};

export interface StudioProps {
  design: Design;
  starter: Design;
  targets: Targets;
  validation: Validation;
  at: Places;
  onChange: (d: Design, at?: Places) => void;
  onRestart: (start: 'starter' | 'empty') => void;
  /** Takes the last change back; absent when there is none. */
  onUndo: (() => void) | undefined;
  big: boolean;
}

export function Studio({ design, starter, targets, validation, at, onChange, onRestart, onUndo, big }: StudioProps) {
  const arrow = `${useId().replace(/:/g, '')}arrow`;
  const board = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<Picked>(null);
  const [joining, setJoining] = useState<string | null>(null);
  const [tip, setTip] = useState<At | null>(null);
  const [moving, setMoving] = useState<{ id: string; at: At } | null>(null);
  const [ghost, setGhost] = useState<{ kind: ComponentKind; x: number; y: number } | null>(null);
  const [sending, setSending] = useState(false);
  const [surge, setSurge] = useState<number>(1);
  const [off, setOff] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  /** A drag ends with a click on the same element; that click is not a press. */
  const dragged = useRef(false);

  const headroom = targets.headroom ?? 0.8;
  const has = (id: string | null): id is string => id !== null && design.components.some((c) => c.id === id);
  const down = has(off) ? off : null;
  const calm = useMemo((): CheckResult | null => {
    if (!validation.ok) return null;
    try {
      return check(design, targets);
    } catch {
      return null;
    }
  }, [design, targets, validation.ok]);
  const result = useMemo((): CheckResult | null => {
    if (calm === null || (down === null && surge === 1)) return calm;
    try {
      return check(down === null ? design : inject(design, { kind: 'down', component: down }), targets, { peakScale: surge });
    } catch {
      return null;
    }
  }, [calm, design, targets, down, surge]);
  const advice = useMemo(() => coach(design, starter, targets, validation, calm), [design, starter, targets, validation, calm]);

  const pos = positions(design, at);
  if (moving !== null) pos.set(moving.id, moving.at);
  const places = [...pos.values()];
  const W = Math.max(0, ...places.map((p) => p.x)) + NODE_W + PAD + 24;
  const H = Math.max(ROW * 2, ...places.map((p) => p.y + NODE_H + PAD));
  const evalOf = (id: string) => result?.atPeak.components.find((e) => e.id === id);
  const part = picked?.kind === 'part' ? design.components.find((c) => c.id === picked.id) : undefined;
  const linkAt = picked?.kind === 'link' ? design.links.findIndex((l) => l.from === picked.from && l.to === picked.to) : -1;
  const link = design.links[linkAt];
  const named = (id: string) => {
    const c = design.components.find((x) => x.id === id);
    return c === undefined ? id : nameOf(c);
  };
  const started = design.components.length > 1;

  // A part just added or picked is brought into view inside the board; the page itself stays put.
  const shown = part === undefined ? undefined : pos.get(part.id);
  const [sx, sy] = [shown?.x, shown?.y];
  useEffect(() => {
    const el = board.current;
    if (el === null || sx === undefined || sy === undefined) return;
    if (sx + NODE_W + PAD > el.scrollLeft + el.clientWidth) el.scrollLeft = sx + NODE_W + PAD * 2 - el.clientWidth;
    else if (sx < el.scrollLeft) el.scrollLeft = sx - PAD;
    if (sy + NODE_H > el.scrollTop + el.clientHeight) el.scrollTop = sy + NODE_H + PAD - el.clientHeight;
    else if (sy < el.scrollTop) el.scrollTop = sy - PAD;
  }, [sx, sy]);

  const letGo = () => {
    setJoining(null);
    setTip(null);
  };
  useEffect(() => {
    if (joining === null) return;
    const stop = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setJoining(null);
      setTip(null);
    };
    window.addEventListener('keydown', stop, true);
    return () => window.removeEventListener('keydown', stop, true);
  }, [joining]);

  const onBoard = (x: number, y: number): At | null => {
    const el = board.current;
    const r = el?.getBoundingClientRect();
    if (el === null || r === undefined || x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
    return { x: x - r.left + el.scrollLeft, y: y - r.top + el.scrollTop };
  };
  const partAt = (p: At): string | null => [...pos].reverse().find(([, q]) => p.x >= q.x - 8 && p.x <= q.x + NODE_W + 8 && p.y >= q.y - 8 && p.y <= q.y + NODE_H + 8)?.[0] ?? null;

  const add = (kind: ComponentKind, where: At | null) => {
    const from = picked?.kind === 'part' && has(picked.id) ? picked.id : null;
    const r = putPart(design, starter, kind, from);
    setPicked({ kind: 'part', id: r.id });
    setNote(from === null ? `${PART[kind].name} added.` : `${PART[kind].name} added after ${named(from)}.`);
    // Dropped: where it was let go. Pressed: beside the part it follows, once that part has been moved by hand.
    const moved = from === null ? undefined : at[from];
    let spot: At | null = where === null ? (moved === undefined ? null : { x: moved.x + COL, y: moved.y }) : { x: Math.max(0, Math.round(where.x - NODE_W / 2)), y: Math.max(0, Math.round(where.y - PIC_H / 2)) };
    if (where === null && spot !== null) {
      const taken = (s: At) => places.some((q) => Math.abs(q.x - s.x) < NODE_W && Math.abs(q.y - s.y) < NODE_H);
      while (taken(spot)) spot = { x: spot.x, y: spot.y + ROW };
    }
    onChange(r.design, spot === null ? at : { ...at, [r.id]: spot });
  };
  const connect = (from: string, to: string) => {
    letGo();
    if (from === to) return;
    if (design.links.some((l) => l.from === from && l.to === to)) return setNote('Those two are already connected.');
    if (closesLoop(design, from, to)) return setNote('That would send requests round in a circle, so it was not connected.');
    setNote(`${named(from)} now sends to ${named(to)}.`);
    onChange(join(design, starter, from, to));
  };
  const remove = (id: string) => {
    setPicked(null);
    setNote(`${named(id)} removed.`);
    onChange(removeComponent(design, id), Object.fromEntries(Object.entries(at).filter(([k]) => k !== id)));
  };
  const press = (id: string) => {
    if (joining !== null) return connect(joining, id);
    setPicked(part?.id === id ? null : { kind: 'part', id });
  };
  const restart = (start: 'starter' | 'empty') => {
    setPicked(null);
    setOff(null);
    letGo();
    setNote(null);
    onRestart(start);
  };
  /** True once, right after a drag: the browser sends a click when the pointer is let go. */
  const wasDrag = () => {
    const was = dragged.current;
    dragged.current = false;
    return was;
  };

  /** Follows a pointer from a press to its release; `drop` hears whether it really moved. */
  const follow = (e: Pointer, move: (x: number, y: number) => void, drop: (x: number, y: number, moved: boolean) => void) => {
    if (e.button !== 0) return;
    const [x0, y0] = [e.clientX, e.clientY];
    let moved = false;
    dragged.current = false;
    const onMove = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return;
      moved = true;
      move(ev.clientX, ev.clientY);
    };
    const end = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      dragged.current = moved;
      if (moved) setTimeout(() => (dragged.current = false), 0);
      drop(ev.clientX, ev.clientY, moved && ev.type === 'pointerup');
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };
  const dragPart = (e: Pointer, id: string) => {
    const p = pos.get(id);
    if (p === undefined) return;
    const [x0, y0] = [e.clientX, e.clientY];
    const to = (x: number, y: number): At => ({ x: Math.max(0, Math.round(p.x + x - x0)), y: Math.max(0, Math.round(p.y + y - y0)) });
    follow(
      e,
      (x, y) => setMoving({ id, at: to(x, y) }),
      (x, y, moved) => {
        setMoving(null);
        if (moved) onChange(design, { ...at, [id]: to(x, y) });
      },
    );
  };
  const dragJoin = (e: Pointer, id: string) =>
    follow(
      e,
      (x, y) => {
        setJoining(id);
        setTip(onBoard(x, y));
      },
      (x, y, moved) => {
        if (!moved) return;
        const p = onBoard(x, y);
        const hit = p === null ? null : partAt(p);
        if (hit === null) letGo();
        else connect(id, hit);
      },
    );
  const dragNew = (e: Pointer, kind: ComponentKind) => {
    // On a touch screen a swipe over the parts scrolls; a tap adds one.
    if (e.pointerType === 'touch') return;
    follow(
      e,
      (x, y) => setGhost({ kind, x, y }),
      (x, y, moved) => {
        setGhost(null);
        const p = moved ? onBoard(x, y) : null;
        if (p !== null) add(kind, p);
      },
    );
  };
  const nudge = (id: string, key: string): boolean => {
    const step = ({ ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] } as Record<string, [number, number]>)[key];
    const p = pos.get(id);
    if (step === undefined || p === undefined) return false;
    onChange(design, { ...at, [id]: { x: Math.max(0, p.x + step[0]), y: Math.max(0, p.y + step[1]) } });
    return true;
  };

  /** Why the users did, or did not, notice the part that was switched off. */
  const downWhy = (() => {
    if (down === null || result === null) return null;
    const e = evalOf(down);
    const name = named(down);
    if (e === undefined || e.rps <= 0) return `No requests go to ${name}, so nobody notices.`;
    if (result.atPeak.availability <= 0) return `Every request needs ${name}, so nothing works until it is back.`;
    if (calm !== null && calm.atPeak.availability - result.atPeak.availability < 1e-9) return `Users still get their answer: the work for ${name} waits in the queue before it. It must come back before the queue is full.`;
    return `${pct(1 - result.atPeak.availability)} of requests now fail, because they need ${name}.`;
  })();

  const out = (id: string): At => ({ x: (pos.get(id)?.x ?? 0) + NODE_W - 4, y: (pos.get(id)?.y ?? 0) + PIC_H / 2 });
  const into = (id: string): At => ({ x: (pos.get(id)?.x ?? 0) + 8, y: (pos.get(id)?.y ?? 0) + PIC_H / 2 });
  const links = design.links.filter((l) => pos.has(l.from) && pos.has(l.to) && l.from !== l.to);

  const wire = (l: Link) => {
    const d = curve(out(l.from), into(l.to));
    const rate = (evalOf(l.from)?.rps ?? 0) * (l.share ?? 1);
    const dots = !sending || rate <= 0 || l.from === down ? 0 : Math.min(6, 1 + Math.round(Math.log10(Math.max(1, rate))));
    return (
      <g key={`${l.from}>${l.to}`} data-picked={link === l} data-async={l.async === true} data-dead={sending && down !== null && (l.from === down || l.to === down)}>
        <path className="sds-wire" d={d} markerEnd={`url(#${arrow})`} />
        {Array.from({ length: dots }, (_, i) => (
          <circle key={`${d}${String(i)}`} className="sds-dot" r="4">
            <animateMotion dur="2.4s" begin={`${String(-(i * 2.4) / dots)}s`} repeatCount="indefinite" path={d} />
          </circle>
        ))}
      </g>
    );
  };
  const shareButton = (l: Link) => {
    const [a, b] = [out(l.from), into(l.to)];
    const share = pct(l.share ?? 1);
    return (
      <button
        key={`${l.from}>${l.to}`}
        type="button"
        className="sds-share"
        style={{ left: (a.x + b.x) / 2, top: (a.y + b.y) / 2 + 20 }}
        aria-pressed={link === l}
        aria-label={`Connection from ${named(l.from)} to ${named(l.to)}, ${share} of requests`}
        onClick={() => setPicked(link === l ? null : { kind: 'link', from: l.from, to: l.to })}
      >
        {share}
      </button>
    );
  };
  const node = (c: Component) => {
    const p = pos.get(c.id) ?? { x: 0, y: 0 };
    const e = evalOf(c.id);
    const isOff = sending && c.id === down;
    const state: NodeState = !sending || result === null ? 'unknown' : nodeState(e, design.entry, headroom);
    const line = isOff ? 'Switched off' : says(state, e?.utilisation ?? 0, e?.rps ?? 0);
    return (
      <div
        key={c.id}
        className="sds-node"
        data-part={c.id}
        data-state={isOff ? 'off' : state}
        data-picked={part?.id === c.id}
        data-from={joining === c.id}
        data-hint={advice.part === c.id}
        data-moving={moving?.id === c.id}
        style={{ left: p.x, top: p.y, width: NODE_W }}
      >
        <button
          type="button"
          className="sds-node__main"
          aria-pressed={part?.id === c.id}
          onPointerDown={(ev) => dragPart(ev, c.id)}
          onClick={() => {
            if (!wasDrag()) press(c.id);
          }}
          onKeyDown={(ev) => {
            if (nudge(c.id, ev.key)) ev.preventDefault();
            else if (ev.key === 'Delete' && c.id !== design.entry) remove(c.id);
          }}
        >
          <PartPicture prop={PART[c.kind].prop} tint={isOff || state === 'saturated' ? 'bad' : state === 'at-risk' ? 'warn' : null} />
          <span className="sds-node__name">{nameOf(c)}</span>
          {c.kind !== 'client' && <span className="sds-node__copies">{copiesText(c.replicas)}</span>}
          {line !== '' && (
            <span className="sds-node__state">
              <StateMark state={isOff ? 'saturated' : state} size={12} /> {line}
            </span>
          )}
        </button>
        <button
          type="button"
          className="sds-node__join"
          aria-label={`Connect ${nameOf(c)} to another part`}
          onPointerDown={(ev) => dragJoin(ev, c.id)}
          onClick={() => {
            if (wasDrag()) return;
            setTip(null);
            setJoining(joining === c.id ? null : c.id);
          }}
        />
      </div>
    );
  };

  return (
    <div className="sds" data-big={big}>
      <p className="sds-goal">
        Build a system that carries <strong>{fmt(targets.peakRps)} requests a second</strong>, answers within <strong>{ms(targets.latencyMs)}</strong> and is up{' '}
        <strong>{nines(targets.availability)}</strong> of the time.
      </p>

      <div className="sds-coach" data-tone={advice.tone} role="status" aria-label="What to do next">
        <div>
          <p className="sds-coach__say">{advice.say}</p>
          <p className="sds-coach__why">{advice.why}</p>
        </div>
        {advice.fix !== undefined && <Button onClick={() => onChange(advice.fix?.design ?? design)}>{advice.fix.label}</Button>}
      </div>

      <div className="sds-main">
      <ul className="sds-parts" aria-label="Parts you can add">
        {PALETTE.map((k) => (
          <li key={k}>
            <button
              type="button"
              className="sds-new"
              title={PART[k].job}
              aria-label={`Add ${PART[k].name}. ${PART[k].job}`}
              onPointerDown={(e) => dragNew(e, k)}
              onClick={() => {
                if (!wasDrag()) add(k, null);
              }}
            >
              <PartPicture prop={PART[k].prop} />
              <span>{PART[k].name}</span>
            </button>
          </li>
        ))}
      </ul>

      <div className="sds-bar">
        <Button {...(started ? { variant: 'primary' as const } : {})} aria-pressed={sending} onClick={() => setSending((s) => !s)} disabled={!started}>
          {sending ? 'Stop the traffic' : 'Send traffic'}
        </Button>
        <label className="sds-surge">
          <span className="u-visually-hidden">How much traffic</span>
          <select value={surge} onChange={(e) => setSurge(Number(e.target.value))}>
            {SURGES.map((s) => (
              <option key={s} value={s}>
                {s === 1 ? 'Normal busy hour' : `${String(s)} times more`}
              </option>
            ))}
          </select>
        </label>
        {onUndo !== undefined && (
          <Button variant="quiet" onClick={onUndo}>
            Undo
          </Button>
        )}
        <Button variant="quiet" onClick={() => restart('empty')}>
          Clear the board
        </Button>
        <Button variant="quiet" onClick={() => restart('starter')}>
          Show a finished design
        </Button>
      </div>

      <div
        ref={board}
        className="sds-board"
        role="group"
        aria-label="Design board"
        data-joining={joining !== null}
        data-drop={ghost !== null}
        onPointerMove={(e) => {
          if (joining !== null) setTip(onBoard(e.clientX, e.clientY));
        }}
        onClick={(e) => {
          if ((e.target as Element).closest('button') !== null || wasDrag()) return;
          setPicked(null);
          letGo();
        }}
      >
        <div className="sds-floor" style={{ width: W, height: H }}>
          <svg className="sds-wires" width={W} height={H} aria-hidden="true">
            <defs>
              <marker id={arrow} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M0 0 L10 5 L0 10 Z" className="sds-arrow" />
              </marker>
            </defs>
            {links.map(wire)}
            {joining !== null && tip !== null && pos.has(joining) && <path className="sds-wire sds-wire--new" d={curve(out(joining), tip)} />}
          </svg>
          {links.map(shareButton)}
          {design.components.map(node)}
        </div>
      </div>
      <div className="sds-foot">
        <p className="sds-note" role="status">
          {joining !== null ? `Now press the part ${named(joining)} should send to. Escape cancels.` : (note ?? 'Drag a part onto the board, or press it. Drag from the round dot on a part to connect it to another.')}
        </p>
        {Object.keys(at).length > 0 && (
          <Button variant="quiet" onClick={() => onChange(design, {})}>
            Tidy up
          </Button>
        )}
      </div>
      </div>
      {ghost !== null && (
        <div className="sds-ghost" style={{ left: ghost.x, top: ghost.y }} aria-hidden="true">
          <PartPicture prop={PART[ghost.kind].prop} />
        </div>
      )}

      <div className="sds-side">
      {part !== undefined && (
        <section className="sds-panel" aria-label={`Settings for ${nameOf(part)}`}>
          <p className="sds-panel__job">
            <strong>{nameOf(part)}.</strong> {PART[part.kind].job}
          </p>
          <div className="sds-panel__row">
            <TextField key={part.id} label="Name" name="studio-name" value={part.label} onChange={(s) => onChange(updateComponent(design, part.id, { label: s }))} />
            {part.kind !== 'client' && (
              <div className="sds-copies">
                <Button aria-label="One copy fewer" disabled={!(part.replicas > 1)} onClick={() => onChange(updateComponent(design, part.id, { replicas: part.replicas - 1 }))}>
                  −
                </Button>
                <NumField
                  key={part.id}
                  name="studio-copies"
                  label="Copies"
                  value={part.replicas}
                  problems={validation.problems.filter((q) => q.component === part.id && q.field === 'replicas')}
                  onChange={(n) => onChange(updateComponent(design, part.id, { replicas: n }))}
                />
                <Button aria-label="One copy more" onClick={() => onChange(updateComponent(design, part.id, { replicas: (Number.isFinite(part.replicas) ? part.replicas : 0) + 1 }))}>
                  +
                </Button>
              </div>
            )}
            {part.kind === 'cache' && (
              <label className="sds-range">
                <span>Answers by itself: {pct(part.hitRate ?? 0, 0)}</span>
                <input type="range" min={0} max={100} value={Math.round((part.hitRate ?? 0) * 100)} onChange={(e) => onChange(setHitRate(design, part.id, Number(e.target.value) / 100))} />
              </label>
            )}
          </div>
          <Load e={evalOf(part.id)} copies={part.replicas} headroom={headroom} show={part.kind !== 'client'} />
          <div className="sds-panel__row">
            <Button
              onClick={() => {
                setTip(null);
                setJoining(part.id);
              }}
            >
              Connect to another part
            </Button>
            {part.kind !== 'client' && (
              <Button
                aria-pressed={down === part.id}
                onClick={() => {
                  setOff(down === part.id ? null : part.id);
                  setSending(true);
                }}
              >
                {down === part.id ? 'Switch it back on' : 'Switch it off'}
              </Button>
            )}
            {part.id !== design.entry && (
              <Button variant="quiet" onClick={() => remove(part.id)}>
                Remove it
              </Button>
            )}
          </div>
        </section>
      )}
      {link !== undefined && (
        <section className="sds-panel" aria-label="Connection settings">
          <p className="sds-panel__job">
            <strong>
              {named(link.from)} to {named(link.to)}.
            </strong>{' '}
            {pct(link.share ?? 1)} of the requests that reach {named(link.from)} go on to {named(link.to)}.{link.async === true ? ' The user does not wait for this step.' : ''}
          </p>
          <div className="sds-panel__row">
            <label className="sds-range">
              <span>How many go on</span>
              <input type="range" min={1} max={100} value={Math.max(1, Math.round((link.share ?? 1) * 100))} onChange={(e) => onChange(updateLink(design, linkAt, { share: Number(e.target.value) / 100 }))} />
            </label>
            <Button
              variant="quiet"
              onClick={() => {
                setPicked(null);
                onChange(removeLink(design, linkAt));
              }}
            >
              Remove the connection
            </Button>
          </div>
        </section>
      )}

      {sending && started && <Outcome result={result} why={downWhy} title={down !== null ? `With ${named(down)} switched off` : surge > 1 ? `With ${String(surge)} times the traffic` : 'How your design did'} />}
      </div>
    </div>
  );
}

/** One line for each goal: the worst of the verdicts it covers. */
function Outcome({ result, title, why }: { result: CheckResult | null; title: string; why: string | null }) {
  const rank = { met: 0, 'at-risk': 1, 'not-met': 2 } as const;
  const worst = new Map<Verdict['target'], Verdict>();
  for (const v of result?.verdicts ?? []) {
    const have = worst.get(v.target);
    if (have === undefined || rank[v.status] > rank[have.status]) worst.set(v.target, v);
  }
  return (
    <section className="sds-result" aria-label="How your design did">
      <h4 className="sds-result__h">{title}</h4>
      {result === null ? (
        <p className="sds-note">Fix the problem above first; then the traffic can flow.</p>
      ) : (
        <>
          {why !== null && <p>{why}</p>}
          <ul className="sds-goals">
            {[...worst.values()].map((v) => (
              <li key={v.target} data-status={v.status}>
                <StateMark state={v.status === 'met' ? 'ok' : v.status === 'at-risk' ? 'at-risk' : 'saturated'} size={16} />
                <span>{GOAL[v.target]}</span> <strong>{ANSWER[v.status]}</strong>
              </li>
            ))}
          </ul>
          <p className="sds-note sds-note--mark">
            <ProvenanceMark provenance="modelled" /> Worked out from your design with simple arithmetic, not measured on a real system.
          </p>
        </>
      )}
    </section>
  );
}

/** How full the part is, as a bar and a sentence with the arithmetic in it. */
function Load({ e, copies, headroom, show }: { e: ComponentEval | undefined; copies: number; headroom: number; show: boolean }) {
  if (!show || e === undefined || e.rps <= 0) return null;
  const need = copiesFor(e, copies, headroom);
  return (
    <div className="sds-load">
      <div className="sds-load__bar" data-state={e.utilisation >= 1 ? 'saturated' : e.utilisation > headroom ? 'at-risk' : 'ok'} aria-hidden="true">
        <span style={{ width: `${String(Math.min(100, e.utilisation * 100))}%` }} />
      </div>
      <p>
        {fmt(e.rps)} requests arrive every second. {copiesText(copies)} can serve {fmt(e.capacity)}. {need > copies ? `It needs about ${copiesText(need)}.` : 'That is enough.'}
      </p>
    </div>
  );
}
