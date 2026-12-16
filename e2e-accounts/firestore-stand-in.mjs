import { createServer } from 'node:http';

/**
 * A stand-in for Firestore's REST address, for these tests only: documents in memory, and the same
 * ownership rule as `firestore.rules`. It shows that the site asks properly. It does not test the
 * rules themselves: only Firebase's own emulator or the real project can do that.
 */
const docs = new Map();
const uidOf = (token) => {
  try {
    const t = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
    return t.email_verified === true ? t.user_id : null;
  } catch {
    return null;
  }
};

createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PATCH, DELETE');
  const send = (status, value) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(value));
  };
  if (req.method === 'OPTIONS' || req.url === '/') return send(200, {});
  const at = /^\/v1\/projects\/demo-odyssey\/databases\/\(default\)\/documents\/summaries(?:\/([\w-]+))?(?:\?.*)?$/.exec(req.url ?? '');
  if (at === null) return send(404, { error: 'no such address' });
  const id = at[1];
  const token = (req.headers.authorization ?? '').replace('Bearer ', '');
  if (id === undefined) return token === 'owner' ? send(200, { documents: [...docs.values()] }) : send(403, { error: 'refused' });
  if (uidOf(token) !== id) return send(403, { error: 'refused' });
  if (req.method === 'GET') return docs.has(id) ? send(200, docs.get(id)) : send(404, { error: 'none' });
  if (req.method === 'DELETE') {
    docs.delete(id);
    return send(200, {});
  }
  let text = '';
  for await (const part of req) text += part;
  const { fields } = JSON.parse(text);
  if (Object.keys(fields).join() !== 'data' || typeof fields.data.stringValue !== 'string') return send(403, { error: 'refused' });
  docs.set(id, { name: `projects/demo-odyssey/databases/(default)/documents/summaries/${id}`, fields, updateTime: new Date().toISOString() });
  return send(200, docs.get(id));
}).listen(8099, '127.0.0.1');
