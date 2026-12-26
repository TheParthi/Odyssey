import { describe, expect, it } from 'vitest';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';
import { firebaseVerifier } from './auth.js';

const PROJECT = 'odyssey-test';
const ISSUER = `https://securetoken.google.com/${PROJECT}`;

/** A key pair standing in for Google's, and a token signed the way Firebase signs one. */
async function setup() {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const jwk = { ...(await exportJWK(publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
  const verify = firebaseVerifier(PROJECT, createLocalJWKSet({ keys: [jwk] }));
  const sign = (claims: Record<string, unknown>, o: { iss?: string; aud?: string; sub?: string | null; exp?: string | number } = {}) => {
    let t = new SignJWT(claims).setProtectedHeader({ alg: 'RS256', kid: 'k1' }).setIssuer(o.iss ?? ISSUER).setAudience(o.aud ?? PROJECT).setIssuedAt().setExpirationTime(o.exp ?? '1h');
    if (o.sub !== null) t = t.setSubject(o.sub ?? 'uid-1');
    return t.sign(privateKey);
  };
  return { verify, sign };
}

describe('checking a Firebase sign-in token', () => {
  it('reads who it is from a token signed for this project', async () => {
    const { verify, sign } = await setup();
    expect(await verify(await sign({ email: 'Ana@Example.com', email_verified: true, name: 'Ana' }))).toEqual({
      uid: 'uid-1', email: 'Ana@Example.com', emailVerified: true, name: 'Ana',
    });
  });
  it('treats an address as confirmed only when the token says exactly that', async () => {
    const { verify, sign } = await setup();
    expect((await verify(await sign({ email: 'a@example.com' })))?.emailVerified).toBe(false);
    expect((await verify(await sign({ email: 'a@example.com', email_verified: 'true' })))?.emailVerified).toBe(false);
    // A phone or anonymous sign-in carries no address at all.
    expect(await verify(await sign({}))).toEqual({ uid: 'uid-1', email: '', emailVerified: false, name: '' });
  });
  it('refuses a token made for another project, by another issuer, expired, or naming nobody', async () => {
    const { verify, sign } = await setup();
    expect(await verify(await sign({ email_verified: true }, { aud: 'another-project' }))).toBeNull();
    expect(await verify(await sign({ email_verified: true }, { iss: 'https://securetoken.google.com/another-project' }))).toBeNull();
    expect(await verify(await sign({ email_verified: true }, { iss: 'https://accounts.google.com' }))).toBeNull();
    expect(await verify(await sign({ email_verified: true }, { exp: Math.floor(Date.now() / 1000) - 600 }))).toBeNull();
    expect(await verify(await sign({ email_verified: true }, { sub: null }))).toBeNull();
    expect(await verify(await sign({ email_verified: true }, { sub: '' }))).toBeNull();
  });
  it('refuses a token signed by somebody else, or not signed with RS256, or not a token', async () => {
    const { verify } = await setup();
    const other = await setup();
    expect(await verify(await other.sign({ email_verified: true }))).toBeNull();
    const secret = new TextEncoder().encode('a-shared-secret-that-is-long-enough-to-sign');
    const hs = await new SignJWT({ email_verified: true }).setProtectedHeader({ alg: 'HS256', kid: 'k1' }).setIssuer(ISSUER).setAudience(PROJECT).setSubject('uid-1').setExpirationTime('1h').sign(secret);
    expect(await verify(hs)).toBeNull();
    // "alg: none" - a header and a body with no signature.
    const b64 = (o: object): string => Buffer.from(JSON.stringify(o)).toString('base64url');
    const unsigned = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: ISSUER, aud: PROJECT, sub: 'uid-1', exp: Math.floor(Date.now() / 1000) + 600 })}.`;
    expect(await verify(unsigned)).toBeNull();
    expect(await verify('not-a-token')).toBeNull();
    expect(await verify('')).toBeNull();
  });
  it('says it could not check, rather than no, when Google cannot be reached', async () => {
    const { sign } = await setup();
    const verify = firebaseVerifier(PROJECT, async () => { throw new TypeError('fetch failed'); });
    await expect(verify(await sign({ email_verified: true }))).rejects.toThrow('fetch failed');
  });
});
