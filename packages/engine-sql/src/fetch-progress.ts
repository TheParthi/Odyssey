/**
 * Download with HONEST progress.
 *
 * `Content-Length` describes the bytes on the wire; `response.body` yields bytes AFTER the
 * browser has decompressed them. When the server applies gzip or brotli — which it will, for a
 * 9 MB WASM file — the two are different numbers, and dividing one by the other produces a
 * progress bar that races to 300% and then stalls. So a total is reported only when the
 * response is not content-encoded, and `null` otherwise. The UI must render bytes-so-far with
 * no percentage in that case rather than inventing a denominator.
 */
export async function fetchWithProgress(
  url: string,
  onProgress: (bytesLoaded: number, bytesTotal: number | null) => void,
  signal?: AbortSignal,
): Promise<ArrayBuffer> {
  const response = await fetch(url, signal === undefined ? {} : { signal });
  if (!response.ok) {
    throw new Error(`Could not download ${url}: ${String(response.status)} ${response.statusText}`);
  }
  const encoding = (response.headers.get('content-encoding') ?? '').toLowerCase();
  const encoded = encoding !== '' && encoding !== 'identity';
  const declared = Number.parseInt(response.headers.get('content-length') ?? '', 10);
  const total = !encoded && Number.isFinite(declared) ? declared : null;

  const body = response.body;
  if (body === null) {
    const buffer = await response.arrayBuffer();
    onProgress(buffer.byteLength, buffer.byteLength);
    return buffer;
  }

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value !== undefined) {
      chunks.push(value);
      loaded += value.byteLength;
      onProgress(loaded, total);
    }
  }
  const out = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out.buffer;
}
