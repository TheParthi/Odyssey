// The real server code for the saving suite: a database in memory, on this computer only, and
// the Auth emulator's sign-ins. The emulator does not sign its tokens, so they are only read
// here; the deployed server (apps/api/src/server.ts) accepts nothing without Google's signature.
import { startTestServer } from '../apps/api/dist-e2e/testServer.js';

const verify = async (token) => {
  try {
    const p = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    if (p.aud !== 'demo-odyssey' || typeof p.sub !== 'string') return null;
    return { uid: p.sub, email: p.email ?? '', emailVerified: p.email_verified === true, name: p.name ?? '' };
  } catch {
    return null;
  }
};
const { app } = await startTestServer({}, { verify, adminEmails: ['admin@example.com'], origins: ['http://127.0.0.1:5177'] });
await app.listen({ host: '127.0.0.1', port: 5188 });
console.log('saving suite: api on 5188');
