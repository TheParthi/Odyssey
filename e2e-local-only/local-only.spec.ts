import { expect, test, type APIRequestContext, type BrowserContext, type Page } from '@playwright/test';
import { emailDuplicates } from '../packages/engine-sql/src/problems/defs/email-duplicates.js';
import { setEditor, showCodePane } from '../e2e/actions.js';

/**
 * The launch configuration: accounts on, progress sharing off (owner, 2026-12-21). Every request the
 * browser makes is recorded, and none may go to Firestore, to its stand-in, or to the admin server.
 */
const EMULATOR = 'http://127.0.0.1:9099';
const PROJECT = 'demo-odyssey';
const PASSWORD = `test-only-${String(Date.now())}`;
const FIRESTORE = /firestore|\/documents\/|:8099/i;
/** The admin server exists only beside the development server; a production build must not even ask it. */
const forbidden = (project: string) => (project === 'production' ? /firestore|\/documents\/|:8099|admin-api/i : FIRESTORE);
let FORBIDDEN = FIRESTORE;

let n = 0;
const someone = () => `local${String(Date.now())}-${String(++n)}@example.com`;

/**
 * A production build calls Google's Auth addresses directly. Here they are answered by the emulator,
 * which serves the same API under its own address, so no real Firebase project is touched.
 */
async function toEmulator(context: BrowserContext): Promise<void> {
  await context.route(/^https:\/\/(identitytoolkit|securetoken)\.googleapis\.com\//, async (route) => {
    const u = new URL(route.request().url());
    const response = await route.fetch({ url: `${EMULATOR}/${u.host}${u.pathname}${u.search}` });
    await route.fulfill({ response });
  });
}

function record(context: BrowserContext): string[] {
  const seen: string[] = [];
  context.on('request', (r) => seen.push(`${r.method()} ${r.url()}`));
  return seen;
}

async function link(request: APIRequestContext, email: string, type: 'VERIFY_EMAIL' | 'PASSWORD_RESET'): Promise<string> {
  const res = await request.get(`${EMULATOR}/emulator/v1/projects/${PROJECT}/oobCodes`);
  const { oobCodes } = (await res.json()) as { oobCodes: Array<{ email: string; requestType: string; oobLink: string }> };
  const found = oobCodes.filter((c) => c.email === email && c.requestType === type).at(-1);
  expect(found, `${type} email for ${email}`).toBeDefined();
  return found?.oobLink ?? '';
}

async function join(page: Page, request: APIRequestContext, email: string): Promise<void> {
  await page.goto('/#/account/register');
  await page.getByLabel('Your name').fill('Asha Local');
  await page.getByLabel('What are you doing now?').selectOption('college');
  await page.getByLabel('College name').fill('Anna University');
  await page.getByLabel('Which year?').selectOption('3rd year');
  await page.getByLabel('Mobile number').fill('98765 43210');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Confirm your email' })).toBeVisible();
  await request.get(await link(request, email, 'VERIFY_EMAIL'));
  await page.getByRole('button', { name: 'I have confirmed it' }).click();
  // Straight into the site: no question about sharing progress.
  await expect(page.getByRole('heading', { level: 1, name: /, Asha$/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Share your progress?' })).toHaveCount(0);
}

const submit = async (page: Page, sql: string) => {
  await showCodePane(page);
  await setEditor(page, sql);
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
};

test.beforeEach(async ({ context }, info) => {
  FORBIDDEN = forbidden(info.project.name);
  if (info.project.name === 'production') await toEmulator(context);
});

test('the whole learner journey sends nothing to Firestore, and progress stays in the browser', async ({ page, context, request }) => {
  const seen = record(context);
  const email = someone();
  await join(page, request, email);

  // Local progress: a problem solved is recorded in this browser, under this account.
  await page.goto('/#/sql/problem-lc182');
  await expect(page.locator('.pbar__title')).toBeVisible({ timeout: 60_000 });
  await submit(page, emailDuplicates.reference);
  await expect
    .poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem('odyssey:attempts') ?? '{"attempts":[]}') as { attempts: Array<{ problemId: string; verdict: string; by?: string }> }).attempts.filter((a) => a.problemId === 'lc182' && a.verdict === 'passed' && typeof a.by === 'string').length), { timeout: 60_000 })
    .toBe(1);
  // The day's first solve lights the streak (local too); it plays to its end and is closed.
  const party = page.getByRole('dialog', { name: /day streak/ });
  await party.getByRole('button', { name: 'Keep going' }).click({ timeout: 60_000 });
  await expect(party).toHaveCount(0);

  // The dashboard loads, counts it, and says where it is kept.
  await page.goto('/#/progress');
  const where = page.locator('[data-dash="storage"]');
  await expect(where).toContainText('this browser, on this device');
  await expect(where).toContainText('Your account only signs you in');
  await expect(page.getByText(/summary you shared|short summary is shared/)).toHaveCount(0);

  // The account page explains that progress is local only, and offers no sharing.
  await page.goto('/#/account');
  await expect(page.locator('[data-acct="local-only"]')).toContainText('kept in this browser, on this device, and is not sent anywhere');
  await expect(page.getByRole('button', { name: /share my progress|keep it private/i })).toHaveCount(0);

  // Delete everything: local data goes, and no request is made for a shared copy.
  await page.goto('/#/progress');
  const before = seen.length;
  await page.getByRole('button', { name: 'Delete everything stored' }).click();
  await expect(page.locator('.dash__cleared').first()).toContainText('Deleted');
  await page.waitForTimeout(2_000);
  expect(seen.slice(before).filter((s) => !/\/assets\/|\/src\/|\/node_modules\/|\/@/.test(s))).toEqual([]);

  // Sign out, and back in.
  await page.goto('/#/account');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Practise software engineering. Watch every line run.' })).toBeVisible();
  await page.goto('/#/account');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).last().click();
  // Signed in again. The profile answers were deleted with everything else in this browser, so they
  // are asked for once more; the account itself stayed. Still no question about sharing.
  await expect(page.getByRole('heading', { level: 1, name: 'A little about you' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Share your progress?' })).toHaveCount(0);

  // Long enough for any background sender (it waited 4 s) to have run.
  await page.waitForTimeout(6_000);
  await page.waitForLoadState('networkidle');

  expect(seen.filter((s) => FORBIDDEN.test(s))).toEqual([]);
  // Authentication really happened, through Firebase Auth's own API.
  expect(seen.some((s) => s.includes('accounts:signUp'))).toBe(true);
  expect(seen.some((s) => s.includes('accounts:signInWithPassword'))).toBe(true);
  expect(seen.some((s) => s.includes('accounts:sendOobCode'))).toBe(true);
  test.info().annotations.push({ type: 'requests', description: `${String(seen.length)} requests recorded, ${String(seen.filter((s) => FORBIDDEN.test(s)).length)} to Firestore or the admin server` });
});

test('a forgotten password is reset by email link, with no Firestore request', async ({ page, context, request }) => {
  const seen = record(context);
  const email = someone();
  await join(page, request, email);
  await page.goto('/#/account');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.goto('/#/account');
  await page.getByRole('link', { name: 'Forgot your password?' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Reset your password' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Send the link' }).click();
  await expect(page.getByText(`If ${email} has an account`)).toBeVisible();
  const next = `${PASSWORD}-new`;
  await request.get(`${await link(request, email, 'PASSWORD_RESET')}&newPassword=${next}`);
  // The new password works.
  await page.goto('/#/account');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(next);
  await page.getByRole('button', { name: 'Sign in', exact: true }).last().click();
  await expect(page.getByRole('heading', { level: 1, name: /, Asha$/ })).toBeVisible();
  expect(seen.filter((s) => FORBIDDEN.test(s))).toEqual([]);
});

test('the admin page and its Firestore steps exist only in development', async ({ page, context, request }, info) => {
  const seen = record(context);
  await join(page, request, someone());
  await page.goto('/#/admin');
  await page.waitForLoadState('networkidle');
  await expect(page.getByText('Firestore')).toHaveCount(0);
  if (info.project.name === 'production') await expect(page.getByRole('heading', { level: 1, name: 'Admin' })).toHaveCount(0);
  else await expect(page.getByRole('heading', { level: 1, name: 'Admin' })).toBeVisible();
  expect(seen.filter((s) => FORBIDDEN.test(s))).toEqual([]);
});

/**
 * Google sign-in, through the emulator's stand-in window. Development only: a production build opens
 * the popup on the real `<project>.firebaseapp.com` handler, which needs a real Firebase project.
 */
test('Google sign-in with sharing off: profile once, no sharing question, no Firestore request', async ({ page, context }, info) => {
  test.skip(info.project.name === 'production', 'the Google popup of a production build needs a real Firebase project (NOT TESTED)');
  const seen = record(context);
  await page.goto('/#/account');
  const opened = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  const popup = await opened;
  await expect(async () => {
    if (!(await popup.locator('#email-input').isVisible())) await popup.getByText('Add new account').click();
    await expect(popup.locator('#email-input')).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 30_000 });
  await popup.locator('#email-input').fill(someone());
  await popup.locator('#display-name-input').fill('Ravi Google');
  await popup.locator('#sign-in').click();
  await expect(page.getByRole('heading', { level: 1, name: 'A little about you' })).toBeVisible();
  await page.getByLabel('What are you doing now?').selectOption('fresher');
  await page.getByLabel('College name').fill('PSG Tech');
  await page.getByLabel('Year you finished').fill('2026');
  await page.getByLabel('Mobile number').fill('+91 98765 43210');
  await page.getByRole('button', { name: 'Save and continue' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /, Ravi$/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Share your progress?' })).toHaveCount(0);
  await page.goto('/#/account');
  await expect(page.locator('[data-acct="local-only"]')).toBeVisible();
  await page.waitForTimeout(6_000);
  expect(seen.filter((s) => FORBIDDEN.test(s))).toEqual([]);
});
