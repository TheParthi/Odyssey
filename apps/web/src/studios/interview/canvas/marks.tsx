import type { ComponentEval, VerdictStatus } from '@odyssey/engine-sysdesign';

/**
 * Drawn marks for a component's modelled state and a verdict's status. Shape and words carry the
 * meaning; colour (from tokens, via CSS) only reinforces it. No glyphs, no emoji.
 *
 * ok / met: filled circle · at risk: open triangle · saturated / not met: square with a cross ·
 * no traffic: dashed open circle · source: open diamond · unknown (not evaluated): open square.
 */
export type NodeState = 'ok' | 'at-risk' | 'saturated' | 'idle' | 'source' | 'unknown';

const NUM = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });
export const pctText = (u: number): string => (Number.isFinite(u) ? `${NUM.format(u * 100)}%` : 'no limit');

export function stateText(state: NodeState, e: ComponentEval | undefined): string {
  switch (state) {
    case 'ok':
      return `OK ${pctText(e?.utilisation ?? 0)}`;
    case 'at-risk':
      return `AT RISK ${pctText(e?.utilisation ?? 0)}`;
    case 'saturated':
      return `SATURATED ${pctText(e?.utilisation ?? 0)}`;
    case 'idle':
      return 'NO TRAFFIC';
    case 'source':
      return `SENDS ${NUM.format(e?.rps ?? 0)}/s`;
    case 'unknown':
      return 'NOT CHECKED';
  }
}

export const STATE_WORD: Readonly<Record<NodeState, string>> = {
  ok: 'OK',
  'at-risk': 'At risk',
  saturated: 'Saturated',
  idle: 'No traffic',
  source: 'Sends the requests',
  unknown: 'Not checked',
};

export function StateMark({ state, size = 14 }: { state: NodeState; size?: number }) {
  return (
    <svg className="sdc-mark" data-state={state} width={size} height={size} viewBox="0 0 14 14" aria-hidden="true" focusable="false">
      {state === 'ok' && <circle cx="7" cy="7" r="5" />}
      {state === 'at-risk' && <path d="M7 1.6 L12.6 12 L1.4 12 Z" />}
      {state === 'saturated' && (
        <>
          <rect x="1.5" y="1.5" width="11" height="11" rx="1" />
          <path d="M4 4 L10 10 M10 4 L4 10" />
        </>
      )}
      {state === 'idle' && <circle cx="7" cy="7" r="5" strokeDasharray="2.4 2" />}
      {state === 'source' && <path d="M7 1.5 L12.5 7 L7 12.5 L1.5 7 Z" />}
      {state === 'unknown' && <rect x="2" y="2" width="10" height="10" rx="1" />}
    </svg>
  );
}

const VERDICT_STATE: Readonly<Record<VerdictStatus, NodeState>> = { met: 'ok', 'at-risk': 'at-risk', 'not-met': 'saturated' };
export const VERDICT_WORD: Readonly<Record<VerdictStatus, string>> = { met: 'Met', 'at-risk': 'At risk', 'not-met': 'Not met' };

export function VerdictBadge({ status }: { status: VerdictStatus }) {
  return (
    <span className="sdc-badge" data-status={status}>
      <StateMark state={VERDICT_STATE[status]} size={14} />
      <span>{VERDICT_WORD[status]}</span>
    </span>
  );
}
