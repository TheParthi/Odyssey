import { buildApp } from './app.js';
import { firebaseVerifier } from './auth.js';
import { migrate, pgDb } from './db.js';

const need = (name: string): string => {
  const v = process.env[name];
  if (v === undefined || v === '') throw new Error(`Missing environment variable ${name}`);
  return v;
};

const db = await pgDb(need('DATABASE_URL'));
await migrate(db);
const app = buildApp({
  db,
  verify: firebaseVerifier(need('FIREBASE_PROJECT_ID')),
  adminEmails: (process.env['ADMIN_EMAILS'] ?? '').split(','),
  origins: need('ALLOWED_ORIGINS').split(',').map((s) => s.trim()).filter(Boolean),
});
const port = Number(process.env['PORT'] ?? 8080);
await app.listen({ host: '0.0.0.0', port });
console.log(`odyssey api listening on ${String(port)}`);

const stop = async (): Promise<void> => {
  await app.close();
  await db.close();
  process.exit(0);
};
process.on('SIGTERM', () => void stop());
process.on('SIGINT', () => void stop());
