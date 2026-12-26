/**
 * The security headers with the Odyssey server's address added to what the page may call.
 * Without a server they are deploy/headers.json exactly. Used by the build that writes them
 * (vite.config.ts) and by the check that reads them back (scripts/build-live.mjs).
 *
 * @param {Readonly<Record<string, string>>} headers
 * @param {string | undefined} apiBase VITE_API_BASE
 * @returns {Record<string, string>}
 */
export function withServer(headers, apiBase) {
  if (!apiBase) return { ...headers };
  const url = new URL(apiBase);
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (url.protocol !== 'https:' && !local) throw new Error('VITE_API_BASE must be an https address');
  if (url.pathname !== '/' || url.search !== '' || url.hash !== '') throw new Error('VITE_API_BASE must be a server address with nothing after it');
  const name = 'Content-Security-Policy';
  const policy = headers[name] ?? '';
  const next = policy.replace(/connect-src [^;]*/, (m) => `${m} ${url.origin}`);
  if (next === policy) throw new Error('deploy/headers.json has no connect-src to add the server to');
  return { ...headers, [name]: next };
}
