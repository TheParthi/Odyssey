import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Action } from './IdeToolbar.js';

/**
 * How a studio's practice component (which owns its runners) hands Run / Simulate / Submit up to
 * the problem bar, which shows them. A component that renders outside a problem page sees no
 * provider and keeps its own buttons, so it behaves exactly as before on its own.
 */
export interface ActionSet {
  readonly run?: () => void;
  readonly simulate?: () => void;
  readonly submit?: () => void;
  readonly busy: Action | null;
  /** Shown as the Simulate button's reason, e.g. a compiled language's plain run. */
  readonly simulateNote?: string;
}

interface Registry {
  readonly set: (owner: string, a: ActionSet | null) => void;
}

const Ctx = createContext<Registry | null>(null);

/** True inside a problem page: the component should not draw its own Run / Submit buttons. */
export function useInProblemFrame(): boolean {
  return useContext(Ctx) !== null;
}

/** Register this component's actions under `owner`; several owners merge (Playground + judge). */
export function useRegisterActions(owner: string, a: ActionSet | null) {
  const reg = useContext(Ctx);
  const latest = useRef(a);
  latest.current = a;
  const busy = a?.busy ?? null;
  const has = a === null ? '' : `${a.run ? 'r' : ''}${a.simulate ? 's' : ''}${a.submit ? 'u' : ''}${a.simulateNote ?? ''}`;
  useEffect(() => {
    if (reg === null) return;
    const cur = latest.current;
    reg.set(
      owner,
      cur === null
        ? null
        : {
            busy,
            ...(cur.run ? { run: () => latest.current?.run?.() } : {}),
            ...(cur.simulate ? { simulate: () => latest.current?.simulate?.() } : {}),
            ...(cur.submit ? { submit: () => latest.current?.submit?.() } : {}),
            ...(cur.simulateNote === undefined ? {} : { simulateNote: cur.simulateNote }),
          },
    );
  }, [reg, owner, busy, has]);
  useEffect(() => () => reg?.set(owner, null), [reg, owner]);
}

/** Merges every owner's actions; `busy` is whichever owner is busy. */
export function ActionsProvider({ children }: { children: (merged: ActionSet) => ReactNode }) {
  const [sets, setSets] = useState<Record<string, ActionSet>>({});
  const [reg] = useState<Registry>(() => ({
    set: (owner, a) =>
      setSets((s) => {
        if (a === null) {
          if (!(owner in s)) return s;
          const { [owner]: _gone, ...rest } = s;
          return rest;
        }
        return { ...s, [owner]: a };
      }),
  }));
  const all = Object.values(sets);
  const merged: ActionSet = {
    busy: all.find((a) => a.busy !== null)?.busy ?? null,
    ...Object.assign({}, ...all.map((a) => ({ ...(a.run ? { run: a.run } : {}), ...(a.simulate ? { simulate: a.simulate } : {}), ...(a.submit ? { submit: a.submit } : {}), ...(a.simulateNote === undefined ? {} : { simulateNote: a.simulateNote }) }))),
  };
  return <Ctx.Provider value={reg}>{children(merged)}</Ctx.Provider>;
}
