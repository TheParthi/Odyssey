/**
 * P-2, measured: what does a SECOND visit cost?
 *
 * Phase 1 measured a cold load and never measured a warm one, so "the engine is downloaded
 * once" was an assumption. This script makes three visits against the real preview build in
 * one persistent Chrome profile — so the HTTP disk cache survives between them — and times
 * how long the engine takes to become ready:
 *
 *   1  cold          fresh profile, unthrottled
 *   2  warm          new browser session, same profile, unthrottled
 *   3  warm+slow     same session, network throttled hard
 *
 * Visit 3 is the decisive one. If the engine's ~5.5 MB still had to cross the network, a
 * throttled visit cannot be fast. If it is fast, the bytes came from the browser's cache.
 *
 * Usage: node scripts/measure-warm-cache.mjs <profileDir> <outJson> [kbps]
 */
import { chromium } from '@playwright/test';
import fs from 'node:fs';

const PROFILE = process.argv[2];
const OUT = process.argv[3];
const KBPS = Number(process.argv[4] ?? 400);
const BASE = 'http://localhost:4173';
const LESSON = `${BASE}/#/sql/sql-02-where`;

async function visit(label, { throttleKbps = null, reuse = null, cpuRate = null } = {}) {
  process.stdout.write(`\n[${label}] starting${throttleKbps === null ? '' : ` at ${throttleKbps} kbps`}\n`);
  const ctx =
    reuse ??
    (await chromium.launchPersistentContext(PROFILE, {
      headless: true,
      viewport: { width: 1280, height: 800 },
    }));
  const page = reuse ? (ctx.pages()[0] ?? (await ctx.newPage())) : await ctx.newPage();
  await page.addInitScript(() => {
    // Consent is already granted: this measures transfer, not the opt-in dialogue.
    localStorage.setItem('odyssey:engine-optin', 'granted');
  });

  const client = await ctx.newCDPSession(page);
  await client.send('Network.enable');
  if (cpuRate !== null) await client.send('Emulation.setCPUThrottlingRate', { rate: cpuRate });
  if (throttleKbps !== null) {
    await client.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: (throttleKbps * 1024) / 8,
      uploadThroughput: (throttleKbps * 1024) / 8,
    });
  }
  const byId = new Map();
  const seen = [];
  client.on('Network.responseReceived', (e) =>
    byId.set(e.requestId, {
      url: e.response.url,
      status: e.response.status,
      fromDiskCache: e.response.fromDiskCache === true,
    }),
  );
  client.on('Network.loadingFinished', (e) => {
    const r = byId.get(e.requestId);
    if (r !== undefined) seen.push({ ...r, bytes: e.encodedDataLength });
  });

  const t0 = Date.now();
  await page.goto(LESSON, { waitUntil: 'load' });
  // time-to-first-content: the lesson is readable. The engine has not been touched.
  await page.locator('.lesson__title').first().waitFor({ timeout: 60_000 });
  const firstContentMs = Date.now() - t0;

  // The engine starts when the learner runs something. Start the clock for it separately,
  // because Q-G6 requires the two numbers to be reported apart.
  const tRun = Date.now();
  await page.getByRole('textbox', { name: 'Your SQL query' }).fill('select count(*) from employees');
  await page.getByRole('button', { name: 'Run query' }).click();
  await page.locator('.results__count').first().waitFor({ timeout: 300_000 });
  const engineReadyMs = Date.now() - tRun;

  const engine = seen.filter((r) => /pglite|initdb/.test(r.url));
  const out = {
    label,
    throttleKbps,
    cpuThrottlingRate: cpuRate,
    timeToFirstContentMs: firstContentMs,
    timeFromRunToFirstResultMs: engineReadyMs,
    requestsSeenByPageSession: seen.length,
    bytesSeenByPageSession: seen.reduce((a, r) => a + r.bytes, 0),
    engineRequestsSeenByPageSession: engine.length,
    engineBytesSeenByPageSession: engine.reduce((a, r) => a + r.bytes, 0),
    statuses: seen.reduce((a, r) => {
      const k = `${r.status}${r.fromDiskCache ? ' (disk cache)' : ''}`;
      a[k] = (a[k] ?? 0) + 1;
      return a;
    }, {}),
  };
  process.stdout.write(`${JSON.stringify(out)}\n`);
  return { ctx, out };
}

async function visitIn(dir, label, opts) {
  const ctx = await chromium.launchPersistentContext(dir, {
    headless: true,
    viewport: { width: 1280, height: 800 },
  });
  return visit(label, { ...opts, reuse: ctx });
}

const results = [];
{
  const { ctx, out } = await visit('1-cold');
  results.push(out);
  await ctx.close();
}
{
  const { ctx, out } = await visit('2-warm-new-session');
  results.push(out);
  const third = await visit(`3-warm-throttled-${KBPS}kbps`, { reuse: ctx, throttleKbps: KBPS });
  results.push(third.out);
  await ctx.close();
}
{
  // A cold start on a slow link. This is network EMULATION, not a WAN measurement: the
  // server is on this machine, so it carries none of a real internet path's loss or jitter.
  const dir = `${PROFILE}-coldslow`;
  fs.rmSync(dir, { recursive: true, force: true });
  const saved = PROFILE;
  const { ctx, out } = await visitIn(dir, `4-cold-throttled-${KBPS}kbps`, { throttleKbps: KBPS });
  results.push(out);
  await ctx.close();
  void saved;
}
{
  // A PROXY for a mid-range device: 4x CPU throttling. It is not a device measurement.
  const dir = `${PROFILE}-cpu`;
  fs.rmSync(dir, { recursive: true, force: true });
  const { ctx, out } = await visitIn(dir, '5-cold-cpu-throttled-4x', { cpuRate: 4 });
  results.push(out);
  await ctx.close();
}
fs.writeFileSync(OUT, JSON.stringify(results, null, 1));
process.stdout.write(`\nWROTE ${OUT}\n`);
