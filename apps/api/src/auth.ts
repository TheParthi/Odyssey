import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

export interface Who {
  readonly uid: string;
  readonly email: string;
  readonly emailVerified: boolean;
  readonly name: string;
}

/** Turns a bearer token into a person, or null if it is no good. Throws when it could not be checked. Injected so tests need no network. */
export type Verify = (token: string) => Promise<Who | null>;

const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

/** Google's keys failing to load is not the person's fault; everything else jose refuses is. */
function aboutTheToken(err: unknown): boolean {
  const code = (err as { code?: unknown } | null)?.code;
  return typeof code === 'string' && /^ERR_(JWT_|JWS_|JWKS_NO_MATCHING_KEY|JWKS_MULTIPLE_MATCHING_KEYS|JOSE_ALG_NOT_ALLOWED|JOSE_NOT_SUPPORTED)/.test(code);
}

/**
 * Firebase ID tokens are ordinary JWTs signed by Google. Checking one needs only Google's
 * public keys, so the server holds no Firebase secret at all.
 *
 * `keys` is Google's published set unless a test hands in its own.
 */
export function firebaseVerifier(projectId: string, keys: JWTVerifyGetKey = createRemoteJWKSet(new URL(JWKS_URL))): Verify {
  return async (token) => {
    try {
      const { payload } = await jwtVerify(token, keys, {
        issuer: `https://securetoken.google.com/${projectId}`,
        audience: projectId,
        algorithms: ['RS256'],
      });
      if (typeof payload.sub !== 'string' || payload.sub === '') return null;
      return {
        uid: payload.sub,
        email: typeof payload['email'] === 'string' ? payload['email'] : '',
        emailVerified: payload['email_verified'] === true,
        name: typeof payload['name'] === 'string' ? payload['name'] : '',
      };
    } catch (err) {
      if (aboutTheToken(err)) return null;
      throw err;
    }
  };
}
