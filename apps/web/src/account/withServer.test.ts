import { describe, expect, it } from 'vitest';
import headers from '../../../../deploy/headers.json';
import { withServer } from '../../build/withServer.mjs';

const CSP = 'Content-Security-Policy';
const connect = (h: Record<string, string>) => /connect-src ([^;]*)/.exec(h[CSP] ?? '')?.[1]?.split(' ') ?? [];

describe('the server in the security headers', () => {
  it('without a server, the headers are the file exactly', () => {
    expect(withServer(headers, '')).toEqual(headers);
    expect(withServer(headers, undefined)).toEqual(headers);
  });
  it('adds that one address to what the page may call, and changes nothing else', () => {
    const next = withServer(headers, 'https://api.example.com');
    expect(connect(next)).toEqual([...connect(headers), 'https://api.example.com']);
    expect((next[CSP] ?? '').replace(' https://api.example.com', '')).toBe((headers as Record<string, string>)[CSP]);
    expect({ ...next, [CSP]: '' }).toEqual({ ...headers, [CSP]: '' });
  });
  it('refuses an address that is not https, or that has more after it', () => {
    expect(() => withServer(headers, 'http://api.example.com')).toThrow('https');
    expect(() => withServer(headers, 'https://api.example.com/v1')).toThrow('nothing after it');
    expect(() => withServer(headers, "https://api.example.com/?x=';script-src *")).toThrow();
  });
});
