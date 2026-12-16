/** A link from an account email: what it is for, and its one-time code. */
const MODES = ['verifyEmail', 'resetPassword', 'verifyAndChangeEmail', 'recoverEmail'] as const;

export interface EmailLink {
  readonly mode: (typeof MODES)[number];
  readonly code: string;
}

/**
 * Only the purpose and the code are read. The link also carries a key and an address to go on to;
 * both are ignored, because anybody can write a link.
 */
export function readLinkFrom(search: string): EmailLink | null {
  const q = new URLSearchParams(search);
  const mode = MODES.find((m) => m === q.get('mode'));
  const code = q.get('oobCode');
  return mode === undefined || code === null || code === '' ? null : { mode, code };
}

/** Read it once and take it out of the address bar, so it is not kept in history or copied by accident. */
export function takeLink(): EmailLink | null {
  const link = readLinkFrom(location.search);
  if (link !== null) history.replaceState(history.state, '', `${location.pathname}${location.hash}`);
  return link;
}
