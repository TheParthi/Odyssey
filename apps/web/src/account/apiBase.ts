/**
 * The Odyssey server that keeps saved work, or '' when this build has none: everything then stays
 * in the browser, as it always did. vite.config.ts writes the value in as a constant, so a build
 * without a server drops the code behind `HAS_SERVER` checks made in the same file.
 */
export const API_BASE: string = (import.meta.env.VITE_API_BASE ?? '').replace(/\/+$/, '');
/** Work is saved to the person's account, and follows them to any browser. */
export const HAS_SERVER: boolean = API_BASE !== '';
