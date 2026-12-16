import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1822, height: 1000 }, colorScheme: 'dark' })).newPage();
await p.goto('http://127.0.0.1:4173/#/dsa', { waitUntil: 'networkidle' });
await p.waitForTimeout(800);
await p.getByText('Back to the lessons').click();
await p.waitForTimeout(1500);
const r = await p.evaluate(() => {
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const b = el.getBoundingClientRect();
    if (b.bottom > 1100 && b.height > 0) {
      const cs = getComputedStyle(el);
      out.push({ tag: el.tagName, cls: (el.className?.baseVal ?? el.className ?? '').toString().slice(0,60), id: el.id, top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height), pos: cs.position, vis: cs.visibility, op: cs.opacity });
    }
  }
  // keep outermost only
  return out.slice(0, 25);
});
console.log(JSON.stringify(r, null, 1));
await b.close();
