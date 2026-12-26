import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Browser, type Page } from '@playwright/test';

/** Work saved to the account, as a person meets it. Run with `npm run test:saving`. */
const EMULATOR = 'http://127.0.0.1:9099';
const PROJECT = 'demo-odyssey';
/** Made up for one run; the emulator forgets every account when it stops. */
const PASSWORD = `test-only-${String(Date.now())}`;
const API = 'http://127.0.0.1:5188/**';
const DRAFT = 'odyssey:draft:v1:saving-test';
const BANK = 'odyssey:dsa-bank:v1';

let n = 0;
const someone = () => `saver${String(Date.now())}-${String(++n)}@example.com`;
const h1 = (page: Page, name: string | RegExp) => page.getByRole('heading', { level: 1, name });
const front = 'Practise software engineering. Watch every line run.';

async function register(page: Page, request: APIRequestContext, email: string): Promise<void> {
  await page.goto('/#/account/register');
  await page.getByLabel('Your name').fill('Asha Test');
  await page.getByLabel('What are you doing now?').selectOption('college');
  await page.getByLabel('College name').fill('Anna University');
  await page.getByLabel('Which year?').selectOption('3rd year');
  await page.getByLabel('Mobile number').fill('98765 43210');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(h1(page, 'Confirm your email')).toBeVisible();
  const res = await request.get(`${EMULATOR}/emulator/v1/projects/${PROJECT}/oobCodes`);
  const { oobCodes } = (await res.json()) as { oobCodes: Array<{ email: string; requestType: string; oobLink: string }> };
  await request.get(oobCodes.filter((c) => c.email === email && c.requestType === 'VERIFY_EMAIL').at(-1)?.oobLink ?? '');
  await page.getByRole('button', { name: 'I have confirmed it' }).click();
}
async function signIn(page: Page, email: string): Promise<void> {
  await page.goto('/#/account');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).last().click();
}
const home = (page: Page) => expect(h1(page, /, Asha$/)).toBeVisible({ timeout: 30_000 });
const set = (page: Page, key: string, value: string) => page.evaluate(([k, v]) => localStorage.setItem(k ?? '', v ?? ''), [key, value]);
const get = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key);
/** Change one stored value (null removes it) and wait until the server has it. */
async function save(page: Page, key: string, value: string | null): Promise<void> {
  const arrived = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/v1/kv') && r.ok() && (r.request().postData() ?? '').includes(`"key":"${key}"`), { timeout: 30_000 });
  if (value === null) await page.evaluate((k) => localStorage.removeItem(k), key);
  else await set(page, key, value);
  await arrived;
}
async function saved(page: Page): Promise<void> {
  await page.goto('/#/account');
  await expect(page.locator('#acct-work').locator('..').getByText('Everything is saved')).toBeVisible({ timeout: 30_000 });
}
const elsewhere = async (browser: Browser): Promise<Page> => (await browser.newContext({ baseURL: 'http://127.0.0.1:5177' })).newPage();
const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target.join(' ')).join(', ')}`);

test('work follows the person to another browser, and comes back after this one is cleared', async ({ page, request, browser }) => {
  const email = someone();
  await register(page, request, email);
  await home(page);
  await save(page, DRAFT, '"def two_sum(): return 7"');
  await saved(page);

  const other = await elsewhere(browser);
  await signIn(other, email);
  // The profile came too: the questions about college are not asked again.
  await home(other);
  expect(await get(other, DRAFT)).toBe('"def two_sum(): return 7"');

  // Everything cleared, as a browser short of space or "clear site data" does.
  await other.evaluate(() => localStorage.clear());
  await other.goto('about:blank');
  await signIn(other, email);
  await home(other);
  expect(await get(other, DRAFT)).toBe('"def two_sum(): return 7"');
  await other.context().close();
});

test('a problem ticked on two devices keeps both ticks, on the page that is open', async ({ page, request, browser }) => {
  const email = someone();
  await register(page, request, email);
  await home(page);
  const other = await elsewhere(browser);
  await signIn(other, email);
  await home(other);
  const bank = (done: string[]) => JSON.stringify({ done, bookmarked: [], revision: {}, passed: {}, code: {}, lastOpened: null, notes: {}, submissions: {}, submissionsDropped: 0, submissionsDroppedBy: {}, hints: {} });
  await save(page, BANK, bank(['two-sum']));
  await save(other, BANK, bank(['valid-anagram']));
  await saved(other);
  expect((JSON.parse((await get(other, BANK)) ?? '{}') as { done: string[] }).done.sort()).toEqual(['two-sum', 'valid-anagram']);
  await other.context().close();
});

test('signing out saves what is left and clears the browser; signing in brings it back', async ({ page, request }) => {
  const email = someone();
  await register(page, request, email);
  await home(page);
  await page.goto('/#/account');
  await set(page, DRAFT, '"last words"');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(h1(page, front)).toBeVisible();
  await page.waitForTimeout(2_000);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => /draft|profile|progress|attempts|^odyssey-sync/.test(k) && k !== 'odyssey-sync-left'))).toEqual([]);
  await signIn(page, email);
  await home(page);
  expect(await get(page, DRAFT)).toBe('"last words"');
});

test('a page opened while signing out is still saving is the one that stays open', async ({ page, request }) => {
  const email = someone();
  await register(page, request, email);
  await home(page);
  await page.goto('/#/account');
  // The last save is held back until the other page has been asked for.
  let release = (): void => undefined;
  const held = new Promise<void>((done) => (release = done));
  await page.route(API, async (r) => {
    if (r.request().method() === 'POST') await held;
    await r.continue();
  });
  const sent = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/v1/kv'));
  await set(page, DRAFT, '"slow words"');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await sent;
  await page.goto('/#/settings');
  release();
  await expect(page.getByLabel('Email')).toBeVisible({ timeout: 20_000 });
  expect(new URL(page.url()).hash).toBe('#/settings');
});

test('with the server away, work stays here, the page says so, and it is saved later', async ({ page, request }) => {
  const email = someone();
  await register(page, request, email);
  await home(page);
  await page.route(API, (r) => r.abort());
  await set(page, DRAFT, '"offline"');
  await page.goto('/#/account');
  await expect(page.getByText('The server cannot be reached.')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('button', { name: 'Account Not saved' })).toBeVisible();
  // Signing out now must not lose it.
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(h1(page, front)).toBeVisible({ timeout: 20_000 });
  expect(await get(page, DRAFT)).toBe('"offline"');
  await page.unroute(API);
  await signIn(page, email);
  await home(page);
  await saved(page);
});

test('a browser with none of their work says when it cannot be loaded', async ({ page, request, browser }, info) => {
  const email = someone();
  await register(page, request, email);
  await home(page);
  const other = await elsewhere(browser);
  await other.route(API, (r) => r.abort());
  await signIn(other, email);
  await expect(other.getByText('Your saved work could not be loaded.')).toBeVisible({ timeout: 20_000 });
  for (const width of [375, 1280]) {
    await other.setViewportSize({ width, height: 800 });
    await other.screenshot({ path: info.outputPath(`failed-${String(width)}.png`) });
  }
  await other.unroute(API);
  await other.getByRole('button', { name: 'Try again' }).click();
  await home(other);
  await other.context().close();
});

test('work that was here first is sent only after a yes', async ({ page, request }, info) => {
  const sent: string[] = [];
  page.on('request', (r) => sent.push(r.postData() ?? ''));
  await page.goto('/');
  await set(page, DRAFT, '"HERE-FIRST"');
  await register(page, request, someone());
  await expect(h1(page, 'Your work can now be saved to your account')).toBeVisible();
  expect(sent.filter((s) => s.includes('HERE-FIRST'))).toEqual([]);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
    for (const width of [375, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: info.outputPath(`keep-${theme}-${String(width)}.png`) });
    }
    expect(await axe(page)).toEqual([]);
  }
  await page.getByRole('button', { name: 'It is mine, save it' }).click();
  await home(page);
  await saved(page);
  expect(sent.some((s) => s.includes('HERE-FIRST'))).toBe(true);
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.locator('#acct-work').scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath(`account-${String(width)}.png`) });
  }
  expect(await axe(page)).toEqual([]);
});

test('work that is somebody else\'s stays out of the account', async ({ page, request }) => {
  const sent: string[] = [];
  page.on('request', (r) => sent.push(r.postData() ?? ''));
  await page.goto('/');
  await set(page, DRAFT, '"NOT-MINE"');
  await register(page, request, someone());
  await page.getByRole('button', { name: 'It is not mine' }).click();
  await home(page);
  expect(await get(page, DRAFT)).toBeNull();
  await saved(page);
  expect(sent.filter((s) => s.includes('NOT-MINE'))).toEqual([]);
});

test('delete everything removes it from the server too, or says that it did not happen', async ({ page, request, browser }) => {
  const email = someone();
  await register(page, request, email);
  await home(page);
  await save(page, DRAFT, '"to delete"');
  await page.goto('/#/progress');
  await page.route(API, (r) => r.abort());
  await page.getByRole('button', { name: 'Delete everything stored' }).click();
  await expect(page.getByText('The deletion was not confirmed, so your work is still in this browser.')).toBeVisible();
  expect(await get(page, DRAFT)).toBe('"to delete"');
  await page.unroute(API);
  await page.getByRole('button', { name: 'Delete everything stored' }).click();
  await expect(page.getByText(/^Deleted \d+ stored items?\./)).toBeVisible();
  expect(await get(page, DRAFT)).toBeNull();
  const other = await elsewhere(browser);
  await signIn(other, email);
  await expect(h1(other, 'A little about you')).toBeVisible({ timeout: 20_000 });
  expect(await get(other, DRAFT)).toBeNull();
  await other.context().close();
});

test('the administrator sees what a person saved and its earlier copies; a member does not', async ({ page, request, browser }, info) => {
  const email = someone();
  await register(page, request, email);
  await home(page);
  await save(page, DRAFT, '"SEEN-BY-ADMIN"');
  await save(page, DRAFT, null);
  await page.goto('/#/admin');
  await expect(page.getByText('This page is for the administrator.')).toBeVisible();

  const boss = await elsewhere(browser);
  await register(boss, request, 'admin@example.com');
  await boss.goto('/#/admin');
  await boss.getByRole('row', { name: new RegExp(email) }).getByRole('link').click();
  await expect(boss.getByRole('heading', { name: 'Saved work' })).toBeVisible();
  await boss.getByText('draft:v1:saving-test').click();
  await boss.getByRole('button', { name: 'Show the earlier copy' }).click();
  await expect(boss.getByText('SEEN-BY-ADMIN')).toBeVisible();
  await boss.screenshot({ path: info.outputPath('admin-person.png'), fullPage: true });
  expect(await axe(boss)).toEqual([]);
  await boss.context().close();
});
