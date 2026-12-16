import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { emailDuplicates } from '../packages/engine-sql/src/problems/defs/email-duplicates.js';
import { setEditor, showCodePane } from '../e2e/actions.js';

/**
 * Accounts, against the local Firebase Auth emulator: no real project, no real person, no email sent.
 * Run with `npm run test:accounts`; docs/FIREBASE-SETUP.md says how.
 */
const EMULATOR = 'http://127.0.0.1:9099';
const PROJECT = 'demo-odyssey';
const OWNER = { Authorization: 'Bearer owner' };
/** Made up for one run; the emulator forgets every account when it stops. */
const PASSWORD = `test-only-${String(Date.now())}`;

let n = 0;
const someone = () => `learner${String(Date.now())}-${String(++n)}@example.com`;

async function link(request: APIRequestContext, email: string, type: 'VERIFY_EMAIL' | 'PASSWORD_RESET' | 'VERIFY_AND_CHANGE_EMAIL'): Promise<string> {
  const res = await request.get(`${EMULATOR}/emulator/v1/projects/${PROJECT}/oobCodes`);
  const { oobCodes } = (await res.json()) as { oobCodes: Array<{ email: string; newEmail?: string; requestType: string; oobLink: string }> };
  const found = oobCodes.filter((c) => (c.email === email || c.newEmail === email) && c.requestType === type).at(-1);
  expect(found, `${type} email for ${email}`).toBeDefined();
  return found?.oobLink ?? '';
}

async function fillRegister(page: Page, email: string, name = 'Asha Test', password = PASSWORD): Promise<void> {
  await page.goto('/#/account/register');
  await page.getByLabel('Your name').fill(name);
  await page.getByLabel('What are you doing now?').selectOption('college');
  await page.getByLabel('College name').fill('Anna University');
  await page.getByLabel('Which year?').selectOption('3rd year');
  await page.getByLabel('Mobile number').fill('98765 43210');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
}

/** Registered, and stopped at the page that waits for the email to be confirmed. */
async function register(page: Page, email: string, name = 'Asha Test'): Promise<void> {
  await fillRegister(page, email, name);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Confirm your email' })).toBeVisible();
}

/** The question everybody is asked once in each browser before the site opens. */
async function answer(page: Page, share = true): Promise<void> {
  await expect(page.getByRole('heading', { level: 1, name: 'Share your progress?' })).toBeVisible();
  await page.getByRole('button', { name: share ? 'Share my progress' : 'Keep it private' }).click();
}

/** Registered, confirmed, and on the home page. */
async function join(page: Page, request: APIRequestContext, email: string, name = 'Asha Test', share = true): Promise<void> {
  await register(page, email, name);
  await request.get(await link(request, email, 'VERIFY_EMAIL'));
  await page.getByRole('button', { name: 'I have confirmed it' }).click();
  await answer(page, share);
  await expect(page.getByRole('heading', { level: 1, name: new RegExp(`, ${name.split(' ')[0] ?? ''}$`) })).toBeVisible();
}

const rail = (page: Page) => page.getByRole('navigation', { name: 'Odyssey' });

async function signIn(page: Page, email: string, password = PASSWORD): Promise<void> {
  await page.goto('/#/account');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).last().click();
}

/** An account made the way the Firebase Console makes one: by the owner, with no confirmation. */
async function madeByOwner(request: APIRequestContext, email: string, extra: Record<string, unknown>): Promise<void> {
  const api = `${EMULATOR}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}`;
  const made = await request.post(`${api}/accounts`, { headers: OWNER, data: { email, password: PASSWORD } });
  const { localId } = (await made.json()) as { localId: string };
  const set = await request.post(`${api}/accounts:update`, { headers: OWNER, data: { localId, ...extra } });
  expect(set.ok()).toBe(true);
}

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target.join(' ')).join(', ')}`);

test('a visitor makes no request to anyone, and sees the front page, not the problems', async ({ page }) => {
  const outside: string[] = [];
  const sdk: string[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.protocol.startsWith('http') && u.port !== '5176') outside.push(r.url());
    if (/firebase/i.test(u.pathname)) sdk.push(r.url());
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Practise software engineering. Watch every line run.' })).toBeVisible();
  // The way in is at the top right corner.
  await expect(page.locator('.shell__bar').getByRole('link', { name: 'Sign in' })).toBeVisible();
  await expect(page.locator('.shell__bar').getByRole('link', { name: 'Create account' })).toBeVisible();
  await page.goto('/#/credits');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
  // The sign-in code is not even downloaded until somebody comes to the door.
  expect(sdk).toEqual([]);
  for (const path of ['dsa/bank', 'sql', 'lld', 'settings', 'progress', 'revision', 'profile', 'lists']) {
    await page.goto(`/#/${path}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' }), path).toBeVisible();
    await expect(page.getByText('That page is for members.')).toBeVisible();
    await expect(rail(page)).toHaveCount(0);
  }
  await page.waitForLoadState('networkidle');
  expect(outside).toEqual([]);
});

test('the running program beside the sign-in form: step, press a bar, type your own', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/account');
  const say = page.locator('.demo__say');
  const best = page.locator('.demo__best-n');
  await expect(say).toHaveText('Start with the first number. So far the biggest is 42.');
  await page.getByRole('button', { name: 'One step forward' }).click();
  await expect(say).toHaveText('Take the first number, 42.');
  await page.getByLabel('Your own numbers').fill('3, 9, 4');
  await expect(best).toHaveText('3');
  for (let i = 0; i < 12; i++) {
    const next = page.getByRole('button', { name: 'One step forward' });
    if (await next.isDisabled()) break;
    await next.click();
  }
  await expect(say).toHaveText('No numbers left. Print 9.');
  await page.getByRole('button', { name: /^3/ }).click();
  await expect(page.getByLabel('Your own numbers')).toHaveValue('18, 9, 4');
  await page.getByLabel('Your own numbers').fill('0, 500');
  await expect(page.getByText('Type 2 to 8 whole numbers')).toBeVisible();
});

test('the page asked for before signing in is the one that opens after', async ({ page, request }) => {
  const email = someone();
  await join(page, request, email);
  await page.goto('/#/account');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.goto('/#/settings');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  // The development server prepares this page the first time it is asked for.
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible({ timeout: 30_000 });
});

test('registering asks for every answer and says which one is missing', async ({ page }) => {
  await fillRegister(page, someone());
  const send = () => page.getByRole('button', { name: 'Create account' }).click();
  const wrong = async (label: string, bad: string, text: string, good: string) => {
    const field = page.getByLabel(label, { exact: true });
    await field.fill(bad);
    await send();
    await expect(page.getByText(text)).toBeVisible();
    await expect(field).toBeFocused();
    await field.fill(good);
  };
  await wrong('Your name', '', 'Enter your name.', 'Asha');
  await wrong('College name', '', 'Enter the name of your college.', 'Anna University');
  await wrong('Mobile number', '12345', 'Enter a 10-digit mobile number', '9876543210');
  await wrong('Password', 'short', 'Use at least 8 characters', PASSWORD);
  await wrong('Confirm password', 'another-one', 'The two passwords are not the same.', PASSWORD);
  await page.getByLabel('What are you doing now?').selectOption('fresher');
  await wrong('Year you finished', '19', 'Enter the year you finished', '2026');
  await page.getByLabel('Email').fill('not-an-address');
  await send();
  await expect(page.locator('.acct__said[data-kind=fault]')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Create your account' })).toBeVisible();
});

test('register, confirm the email, stay signed in across a reload, sign out', async ({ page, request }) => {
  const email = someone();
  await register(page, email);
  await expect(page.getByText(email)).toBeVisible();
  // Nothing opens until the address is confirmed.
  await page.goto('/#/dsa/bank');
  await expect(page.getByRole('heading', { level: 1, name: 'Confirm your email' })).toBeVisible();
  await page.goto('/#/');
  await page.getByRole('button', { name: 'I have confirmed it' }).click();
  await expect(page.getByText('Not confirmed yet.')).toBeVisible();
  await request.get(await link(request, email, 'VERIFY_EMAIL'));
  await page.getByRole('button', { name: 'I have confirmed it' }).click();
  await answer(page);
  await expect(page.getByRole('heading', { level: 1, name: /, Asha$/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Solve your first problem' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: /, Asha$/ })).toBeVisible();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  // The development server prepares the problem list the first time it is asked for.
  await expect(page).toHaveURL(/#\/dsa\/.+/, { timeout: 30_000 });
  await expect(page.getByRole('button', { name: 'Open the menu' })).toBeVisible();

  await page.goto('/#/account');
  await expect(page.getByText('Confirmed', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Practise software engineering. Watch every line run.' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Practise software engineering. Watch every line run.' })).toBeVisible();
});

test('the profile: what was said at sign-up, real counts, and editing', async ({ page, request }, info) => {
  await join(page, request, someone());
  await page.evaluate(() => {
    const day = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
    const a = (problemId: string, n: number, verdict: string) => ({ studio: 'sql', problemId, language: null, at: day(n), timeMs: 60_000, hintsUsed: 0, verdict, mode: 'untimed' });
    localStorage.setItem('odyssey:attempts', JSON.stringify({ version: 1, attempts: [a('lc182', 2, 'failed'), a('lc182', 1, 'passed'), a('lc1211', 0, 'passed'), a('lc1211', 0, 'passed')] }));
  });
  await page.reload();
  await rail(page).getByRole('button', { name: 'Profile' }).click();
  // The development server prepares this page the first time it is asked for.
  await expect(page.getByRole('heading', { level: 1, name: 'Asha Test' })).toBeVisible({ timeout: 30_000 });
  const who = page.getByRole('complementary', { name: 'About you' });
  await expect(who.getByText('3rd year, Anna University')).toBeVisible();
  await expect(who.getByText('+91 98765 43210')).toBeVisible();
  // Three days were worked on; a day counts for the streak only with a problem solved on it.
  await expect(page.locator('.prof__streak-n')).toHaveText('2');
  await expect(page.locator('.prof__totals')).toHaveText(/problems passed2attempts4active days3longest streak2/);
  await expect(page.getByText('4 attempts on 3 days in the last year')).toBeVisible();
  // Pointing at a day says what was submitted on it; the arrow keys do the same.
  const days = page.locator('.year__grid [data-day]');
  await days.last().hover();
  await expect(page.locator('.daytip')).toContainText('1 problem, 2 submissions');
  await page.mouse.move(0, 0);
  await expect(page.locator('.daytip')).toBeHidden();
  await page.locator('.year__scroll').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.daytip')).toContainText('1 problem, 2 submissions');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.daytip')).toContainText('Nothing submitted');
  await page.goto('/#/progress');
  await page.locator('.act__grid [data-day]').last().hover();
  await expect(page.locator('.daytip')).toContainText('1 problem, 2 submissions');
  expect(await axe(page)).toEqual([]);
  await page.screenshot({ path: info.outputPath('daytip.png') });
  await page.goto('/#/profile');
  await expect(page.locator('.prof__goals [data-got]')).toHaveText(['First problem passedReached']);

  // Passed problems are listed by name, not by number.
  await expect(page.locator('.prof__row > :first-child')).toHaveText(['Query Quality Analysis', 'Email Duplicates'], { timeout: 15_000 });

  await page.getByRole('button', { name: 'Edit profile' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Asha Renamed');
  await page.getByLabel('Headline').fill('Learning backend');
  await page.getByLabel('Skills, with commas between them').fill('Java, SQL, Java');
  await page.getByLabel('GitHub').fill('not a name!');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Enter your GitHub user name')).toBeVisible();
  await page.getByLabel('GitHub').fill('asha');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Asha Renamed' })).toBeVisible();
  await expect(who.getByRole('listitem')).toHaveText(['Java', 'SQL']);
  await expect(who.getByRole('link', { name: 'github.com/asha' })).toHaveAttribute('href', 'https://github.com/asha');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Asha Renamed' })).toBeVisible();
  await expect(who.getByText('Learning backend')).toBeVisible();
});

test('changing the email needs the password and the link sent to the new address', async ({ page, request }) => {
  const email = someone();
  const next = someone();
  await join(page, request, email);
  await page.goto('/#/account');
  await page.getByLabel('New email').fill(next);
  await page.getByLabel('Your password', { exact: true }).fill('not-the-password');
  await page.getByRole('button', { name: 'Change email' }).click();
  await expect(page.getByText('The current password is not right.')).toBeVisible();
  await page.getByLabel('Your password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Change email' }).click();
  await expect(page.getByText(`We sent a link to ${next}.`)).toBeVisible();
  await request.get(await link(request, next, 'VERIFY_AND_CHANGE_EMAIL'));
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Practise software engineering. Watch every line run.' })).toBeVisible();
  await signIn(page, email);
  await expect(page.getByText('do not match an account')).toBeVisible();
  await signIn(page, next);
  await expect(page.getByRole('heading', { level: 1, name: /, Asha$/ })).toBeVisible();
  await page.goto('/#/account');
  await expect(page.locator('.acct__email')).toHaveText(next);
});

test('sending the confirmation email again makes a new link', async ({ page, request }) => {
  const email = someone();
  await register(page, email);
  const first = await link(request, email, 'VERIFY_EMAIL');
  await page.getByRole('button', { name: 'Send the email again' }).click();
  await expect(page.getByText(`Sent again to ${email}.`)).toBeVisible();
  expect(await link(request, email, 'VERIFY_EMAIL')).not.toBe(first);
});

test('a forgotten password is reset by link, and an unknown address gets the same answer', async ({ page, request }) => {
  const email = someone();
  await register(page, email);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('link', { name: 'Sign in' }).click();
  await page.getByRole('link', { name: 'Forgot your password?' }).click();
  // The sign-in form has an Email field too: wait until this is the other form.
  await expect(page.getByRole('heading', { level: 1, name: 'Reset your password' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Send the link' }).click();
  await expect(page.getByText(`If ${email} has an account`)).toBeVisible();
  const next = `${PASSWORD}-new`;
  await request.get(`${await link(request, email, 'PASSWORD_RESET')}&newPassword=${next}`);

  const stranger = someone();
  await page.getByLabel('Email').fill(stranger);
  await page.getByRole('button', { name: 'Send the link' }).click();
  await expect(page.getByText(`If ${stranger} has an account`)).toBeVisible();

  await signIn(page, email);
  await expect(page.getByText('do not match an account')).toBeVisible();
  await signIn(page, email, next);
  await answer(page);
  await expect(page.getByRole('heading', { level: 1, name: /, Asha$/ })).toBeVisible();
});

/** The emailed link as it arrives once the console's action URL points at this site. */
async function ourLink(request: APIRequestContext, email: string, type: Parameters<typeof link>[2], mode: string): Promise<string> {
  const code = new URL(await link(request, email, type)).searchParams.get('oobCode') ?? '';
  return `/?mode=${mode}&oobCode=${encodeURIComponent(code)}&apiKey=ignored&continueUrl=https%3A%2F%2Fevil.example&lang=en`;
}

test('the emailed links open Odyssey’s own pages: confirm, change the email, reset the password', async ({ page, request }) => {
  const email = someone();
  await register(page, email);
  const confirm = await ourLink(request, email, 'VERIFY_EMAIL', 'verifyEmail');
  await page.goto(confirm);
  await expect(page.getByRole('heading', { level: 1, name: 'Your email is confirmed' })).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();
  expect(page.url()).not.toContain('oobCode');
  await page.getByRole('button', { name: 'Open Odyssey' }).click();
  await answer(page);
  await expect(page.getByRole('heading', { level: 1, name: /, Asha$/ })).toBeVisible();

  // A code works once.
  await page.goto(confirm);
  await expect(page.getByRole('heading', { level: 1, name: 'This link did not work' })).toBeVisible();
  await expect(page.getByText('It has been used already, or it is too old.')).toBeVisible();
  await page.getByRole('button', { name: 'Go to Odyssey' }).click();

  const next = someone();
  await page.goto('/#/account');
  await page.getByLabel('New email').fill(next);
  await page.getByLabel('Your password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Change email' }).click();
  await expect(page.getByText(`We sent a link to ${next}.`)).toBeVisible();
  await page.goto(await ourLink(request, next, 'VERIFY_AND_CHANGE_EMAIL', 'verifyAndChangeEmail'));
  await expect(page.getByRole('heading', { level: 1, name: 'Your email is changed' })).toBeVisible();
  await expect(page.getByText(next)).toBeVisible();

  await page.goto('/#/account/reset');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByLabel('Email').fill(next);
  await page.getByRole('button', { name: 'Send the link' }).click();
  await expect(page.getByText(`If ${next} has an account`)).toBeVisible();
  await page.goto(await ourLink(request, next, 'PASSWORD_RESET', 'resetPassword'));
  await expect(page.getByRole('heading', { level: 1, name: 'Choose a new password' })).toBeVisible();
  const fresh = `${PASSWORD}-fresh`;
  await page.getByLabel('New password', { exact: true }).fill(fresh);
  await page.getByLabel('Confirm new password', { exact: true }).fill('different-one');
  await page.getByRole('button', { name: 'Save the new password' }).click();
  await expect(page.getByText('The two passwords are not the same.')).toBeVisible();
  await page.getByLabel('Confirm new password', { exact: true }).fill(fresh);
  await page.getByRole('button', { name: 'Save the new password' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Your password is changed' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign in' }).click();
  await signIn(page, next, fresh);
  // This browser was cleared, so the few questions are asked again.
  await expect(page.getByRole('heading', { level: 1, name: 'A little about you' })).toBeVisible();
});

test('changing the password needs the current one, and the new one twice', async ({ page, request }) => {
  const email = someone();
  const next = `${PASSWORD}-changed`;
  await join(page, request, email);
  await page.goto('/#/account');
  const twice = async (text: string) => {
    await page.getByLabel('New password', { exact: true }).fill(text);
    await page.getByLabel('Confirm new password', { exact: true }).fill(text);
  };
  await page.getByLabel('Current password', { exact: true }).fill('not-the-password');
  await twice(next);
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByText('The current password is not right.')).toBeVisible();
  await page.getByLabel('Current password', { exact: true }).fill(PASSWORD);
  await twice(next);
  await page.getByLabel('Confirm new password', { exact: true }).fill(`${next}x`);
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByText('The two new passwords are not the same.')).toBeVisible();
  await twice('short');
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByText('Use at least 8 characters')).toBeVisible();
  await twice(next);
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByText('Password changed.')).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await signIn(page, email, next);
  await expect(page.getByRole('heading', { level: 1, name: /, Asha$/ })).toBeVisible();
});

test('Google sign-in through the emulator’s stand-in window, and a closed window', async ({ page }) => {
  await page.goto('/#/account');
  const closed = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await (await closed).close();
  await expect(page.getByText('The Google window closed before you finished.')).toBeVisible({ timeout: 30_000 });

  const opened = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  const popup = await opened;
  // The stand-in page draws this button before its script listens to it, so the first press can be lost.
  await expect(async () => {
    if (!(await popup.locator('#email-input').isVisible())) await popup.getByText('Add new account').click();
    await expect(popup.locator('#email-input')).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 30_000 });
  await popup.locator('#email-input').fill(someone());
  await popup.locator('#display-name-input').fill('Ravi Google');
  await popup.locator('#sign-in').click();
  // Google gives a name and an email; the rest is asked once.
  await expect(page.getByRole('heading', { level: 1, name: 'A little about you' })).toBeVisible();
  await expect(page.getByLabel('Your name')).toHaveValue('Ravi Google');
  await page.getByRole('button', { name: 'Save and continue' }).click();
  await expect(page.getByText('Choose what you are doing now.')).toBeVisible();
  await page.getByLabel('What are you doing now?').selectOption('fresher');
  await page.getByLabel('College name').fill('PSG Tech');
  await page.getByLabel('Year you finished').fill('2026');
  await page.getByLabel('Mobile number').fill('+91 98765 43210');
  await page.getByRole('button', { name: 'Save and continue' }).click();
  await answer(page);
  await expect(page.getByRole('heading', { level: 1, name: /, Ravi$/ })).toBeVisible();
  await page.goto('/#/account');
  await expect(page.getByText('there is no Odyssey password to change')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Confirm your email' })).toHaveCount(0);
});

const ADMIN = 'admin@example.com';

/** The administrator's account, made once for each run of the emulator, set to what a test needs. */
async function adminAccount(request: APIRequestContext, emailVerified: boolean): Promise<string> {
  const api = `${EMULATOR}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}`;
  await request.post(`${api}/accounts`, { headers: OWNER, data: { email: ADMIN, password: PASSWORD } });
  const found = await request.post(`${api}/accounts:lookup`, { headers: OWNER, data: { email: [ADMIN] } });
  const id = ((await found.json()) as { users: Array<{ localId: string }> }).users[0]?.localId ?? '';
  const set = await request.post(`${api}/accounts:update`, { headers: OWNER, data: { localId: id, password: PASSWORD, emailVerified } });
  expect(set.ok()).toBe(true);
  return id;
}

/** Calls the admin server the way the page does, from inside the page. */
const adminCall = (page: Page, method: string, path: string, token: string | null, body?: unknown) =>
  page.evaluate(
    async ([m, p, t, b]) => {
      const res = await fetch(`/admin-api/${p}`, { method: m, headers: t === null ? {} : { Authorization: `Bearer ${t}` }, ...(b === null ? {} : { body: b }) });
      return { status: res.status, text: await res.text() };
    },
    [method, path, token, body === undefined ? null : JSON.stringify(body)] as const,
  );
async function tokenFor(request: APIRequestContext, email: string): Promise<string> {
  const res = await request.post(`${EMULATOR}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, { data: { email, password: PASSWORD, returnSecureToken: true } });
  return ((await res.json()) as { idToken: string }).idToken;
}

test('the admin server believes nobody but the confirmed administrator', async ({ page, request }) => {
  await page.goto('/');
  for (const path of ['me', 'people', 'summaries']) {
    expect((await adminCall(page, 'GET', path, null)).status).toBe(401);
    expect((await adminCall(page, 'GET', path, 'not.a.token')).status).toBe(401);
  }
  const member = someone();
  await madeByOwner(request, member, { emailVerified: true, customAttributes: JSON.stringify({ admin: true }) });
  const theirs = await tokenFor(request, member);
  expect(await adminCall(page, 'GET', 'people', theirs)).toEqual({ status: 403, text: '{"error":"not-admin"}' });
  expect(await adminCall(page, 'GET', 'summaries', theirs)).toEqual({ status: 403, text: '{"error":"not-admin"}' });
  expect((await adminCall(page, 'POST', 'disable', theirs, { id: 'x' })).status).toBe(403);

  // Somebody who registers with the administrator's address, but cannot confirm it, gets nothing.
  await adminAccount(request, false);
  const early = await tokenFor(request, ADMIN);
  expect((await adminCall(page, 'GET', 'people', early)).status).toBe(403);
  // Another site open in the same browser cannot use it, and neither can another host name.
  const cross = await request.get('http://127.0.0.1:5176/admin-api/me', { headers: { Origin: 'https://evil.example', Authorization: `Bearer ${early}` } });
  expect(await cross.json()).toEqual({ error: 'not-here' });
});

test('the administrator signs in to the admin page: list, search, disable, enable, reset', async ({ page, request }, info) => {
  const id = await adminAccount(request, true);
  const member = someone();
  await madeByOwner(request, member, { emailVerified: true, displayName: 'Meena Member' });

  await signIn(page, ADMIN);
  await answer(page);
  await expect(page).toHaveURL(/#\/admin$/);
  await expect(page.getByRole('heading', { level: 1, name: 'People' })).toBeVisible();
  await expect(rail(page).getByRole('button', { name: 'Admin' })).toBeVisible();
  // No password hash, salt or token ever reaches the page.
  const raw = await adminCall(page, 'GET', 'people', await tokenFor(request, ADMIN));
  expect(raw.status).toBe(200);
  expect(raw.text).not.toMatch(/hash|salt|password[^"]|token/i);
  expect((await adminCall(page, 'POST', 'disable', await tokenFor(request, ADMIN), { id })).text).toBe('{"error":"yourself"}');
  expect((await adminCall(page, 'POST', 'delete', await tokenFor(request, ADMIN), { id: 'x' })).status).toBe(404);

  await page.getByRole('searchbox').fill(member);
  const row = page.getByRole('row').filter({ hasText: member });
  await expect(page.locator('.adm__table tbody tr')).toHaveCount(1);
  await expect(row).toContainText('Meena Member');
  await row.getByRole('button', { name: `Disable ${member}` }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(row).toContainText('Active');
  await row.getByRole('button', { name: `Disable ${member}` }).click();
  await page.getByRole('button', { name: 'Disable account' }).click();
  await expect(page.getByText(`${member} is disabled`)).toBeVisible();
  await expect(row).toContainText('Disabled');
  const refused = await request.post(`${EMULATOR}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, { data: { email: member, password: PASSWORD } });
  expect(await refused.text()).toContain('USER_DISABLED');
  await row.getByRole('button', { name: `Enable ${member}` }).click();
  await expect(row).toContainText('Active');
  await row.getByRole('button', { name: `Reset password for ${member}` }).click();
  await expect(page.getByText(`A password reset link was sent to ${member}.`)).toBeVisible();
  expect(await link(request, member, 'PASSWORD_RESET')).not.toBe('');

  await page.getByRole('searchbox').fill('');
  for (const [w, h] of [[1493, 842], [768, 1024], [375, 667]] as const) {
    await page.setViewportSize({ width: w, height: h });
    for (const theme of ['dark', 'light']) {
      await page.evaluate(async (t) => {
        document.documentElement.dataset['theme'] = t;
        await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined)));
      }, theme);
      expect(await axe(page), `${String(w)} ${theme}`).toEqual([]);
      await page.screenshot({ path: info.outputPath(`admin-${String(w)}-${theme}.png`) });
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test('with no key file the admin page says what to do', async ({ page, request }, info) => {
  await adminAccount(request, true);
  await page.route('**/admin-api/people', (r) => r.fulfill({ status: 409, contentType: 'application/json', body: '{"error":"no-key"}' }));
  await signIn(page, ADMIN);
  await answer(page);
  await expect(page.getByRole('heading', { name: 'One file is missing' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.screenshot({ path: info.outputPath('no-key.png') });
  await page.unroute('**/admin-api/people');
  await page.getByRole('button', { name: 'Check again' }).click();
  await expect(page.locator('.adm__table')).toBeVisible();
});

test('an ordinary member has no Admin entry, and the page tells them so', async ({ page, request }) => {
  await join(page, request, someone());
  await expect(rail(page).getByRole('button', { name: 'Profile' })).toBeVisible();
  await expect(rail(page).getByRole('button', { name: 'Admin' })).toHaveCount(0);
  await page.goto('/#/admin');
  await expect(page.getByText('This page is for the administrator.')).toBeVisible();
  await expect(page.locator('.adm__table')).toHaveCount(0);
});

/** Tries as the judge records them, under the account signed in on this page, and one that is somebody else's. */
const practise = (page: Page) =>
  page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.startsWith('firebase:authUser:')) ?? '';
    const uid = (JSON.parse(localStorage.getItem(key) ?? '{}') as { uid: string }).uid;
    const t = (problemId: string, daysAgo: number, verdict: string, by: string) => ({
      studio: 'sql', problemId, language: null, at: new Date(Date.now() - daysAgo * 86_400_000).toISOString(), timeMs: 1, hintsUsed: 0, verdict, mode: 'untimed', by,
    });
    const attempts = [t('lc511', 0, 'passed', 'somebody-else'), t('lc182', 2, 'failed', uid), t('lc182', 1, 'passed', uid), t('lc1211', 0, 'passed', uid)];
    localStorage.setItem('odyssey:attempts', JSON.stringify({ version: 1, attempts }));
    dispatchEvent(new Event('odyssey:attempts-changed'));
    return uid;
  });
const stored = async (request: APIRequestContext, uid: string): Promise<string | null> => {
  const res = await request.get(`http://127.0.0.1:8099/v1/projects/${PROJECT}/databases/(default)/documents/summaries`, { headers: OWNER });
  const { documents } = (await res.json()) as { documents: Array<{ name: string; fields: { data: { stringValue: string } } }> };
  return documents.find((d) => d.name.endsWith(`/${uid}`))?.fields.data.stringValue ?? null;
};

test('progress: somebody who says yes is seen by the administrator, and can take it back', async ({ page, request, browser }, info) => {
  const email = someone();
  await join(page, request, email, 'Kavya Shares');
  await page.goto('/#/sql/problem-lc586');
  const uid = await practise(page);
  await expect.poll(async () => await stored(request, uid), { timeout: 20_000 }).toContain('lc1211');
  const kept = (await stored(request, uid)) ?? '';
  expect(Object.keys(JSON.parse(kept) as object).sort()).toEqual(['days', 'opened', 'recent', 'solved', 'v', 'won']);
  // Another person's work in the same browser is not reported as hers.
  expect(kept).not.toContain('lc511');

  await adminAccount(request, true);
  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:5176', viewport: { width: 1493, height: 842 } });
  const boss = await context.newPage();
  await signIn(boss, ADMIN);
  await answer(boss, false);
  await boss.getByRole('searchbox').fill(email);
  const row = boss.getByRole('row').filter({ hasText: email });
  await expect(row).toContainText('2 days');
  await expect(row.locator('[data-label=Passed]')).toHaveText('2');
  await boss.getByRole('searchbox').fill(ADMIN);
  await expect(boss.getByRole('row').filter({ hasText: ADMIN })).toContainText('Not shared');
  await boss.getByRole('searchbox').fill(email);
  await boss.screenshot({ path: info.outputPath('people.png') });
  await boss.getByRole('link', { name: 'Kavya Shares' }).click();
  await expect(boss.getByRole('heading', { level: 1, name: 'Kavya Shares' })).toBeVisible();
  await expect(boss.locator('.adm__totals')).toHaveText(/days in a row2longest streak2problems passed2active days3/);
  await expect(boss.locator('.adm__recent')).toContainText('Query Quality Analysis', { timeout: 20_000 });
  await expect(boss.locator('.adm__recent')).toContainText('Email Duplicates');
  await expect(boss.locator('.adm__recent li').first()).toContainText('opened');
  for (const [w, h] of [[1493, 842], [768, 1024], [375, 667]] as const) {
    await boss.setViewportSize({ width: w, height: h });
    for (const theme of ['dark', 'light']) {
      await boss.evaluate(async (t) => {
        document.documentElement.dataset['theme'] = t;
        await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined)));
      }, theme);
      expect(await axe(boss), `${String(w)} ${theme}`).toEqual([]);
      await boss.screenshot({ path: info.outputPath(`person-${String(w)}-${theme}.png`) });
    }
    expect(await boss.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }

  await page.goto('/#/account');
  await page.getByRole('button', { name: 'Stop sharing and delete the copy' }).click();
  await expect(page.getByText('what was shared has been deleted')).toBeVisible();
  expect(await stored(request, uid)).toMatch(/^\{"v":1,"off":"[^"]+"\}$/);
  await boss.reload();
  await expect(boss.getByText('This person has not shared their progress.')).toBeVisible();
  await context.close();
});

test('progress: somebody who says no sends none, and deleting everything removes what was shared', async ({ page, request }) => {
  const sent: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes(':8099') && r.postData() !== null) sent.push(r.postData() ?? '');
  });
  await join(page, request, someone(), 'Nila Private', false);
  await page.clock.install();
  const uid = await practise(page);
  await page.clock.runFor(120_000);
  // Only the answer itself goes out, so that her other browsers stop too.
  expect(sent.length).toBeGreaterThan(0);
  for (const body of sent) expect(body).toMatch(/^\{"fields":\{"data":\{"stringValue":"\{\\"v\\":1,\\"off\\":\\"[\dT:.Z-]+\\"\}"\}\}\}$/);

  await page.goto('/#/account');
  await page.getByRole('button', { name: 'Share my progress' }).click();
  await expect(page.getByText('The person who runs Odyssey can see your progress.')).toBeVisible();
  await expect(async () => {
    await page.clock.runFor(5_000);
    expect(await stored(request, uid)).toContain('lc1211');
  }).toPass({ timeout: 20_000 });
  await page.goto('/#/progress');
  await page.getByRole('button', { name: 'Delete everything stored' }).click();
  await expect(page.getByText('No shared summary is left either.')).toBeVisible();
  expect(await stored(request, uid)).toMatch(/^\{"v":1,"off":"[^"]+"\}$/);
});

test('earlier tries with no name are asked about, and counted only if they are claimed', async ({ page, request }) => {
  await register(page, someone());
  await page.evaluate(() => {
    const at = new Date().toISOString();
    localStorage.setItem('odyssey:attempts', JSON.stringify({ version: 1, attempts: [{ studio: 'sql', problemId: 'lc182', language: null, at, timeMs: 1, hintsUsed: 0, verdict: 'passed', mode: 'untimed' }] }));
  });
  await page.goto('/#/');
  const { oobCodes } = (await (await request.get(`${EMULATOR}/emulator/v1/projects/${PROJECT}/oobCodes`)).json()) as { oobCodes: Array<{ oobLink: string }> };
  await request.get(oobCodes.at(-1)?.oobLink ?? '');
  await page.getByRole('button', { name: 'I have confirmed it' }).click();
  await page.getByLabel('The 1 earlier try saved in this browser is mine. Include it.').check();
  await answer(page);
  const uid = await page.evaluate(() => JSON.parse(localStorage.getItem('odyssey:share-old-tries') ?? '""') as string);
  await expect.poll(async () => await stored(request, uid), { timeout: 20_000 }).toContain('lc182');
});

test('with no database the admin page still lists people, and says what to do', async ({ page, request }, info) => {
  await adminAccount(request, true);
  await page.route('**/admin-api/summaries', (r) => r.fulfill({ status: 409, contentType: 'application/json', body: '{"error":"no-database"}' }));
  await signIn(page, ADMIN);
  await answer(page);
  await expect(page.getByRole('heading', { name: 'Progress needs a database' })).toBeVisible();
  await expect(page.locator('.adm__table')).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.screenshot({ path: info.outputPath('no-database.png') });
  await page.unroute('**/admin-api/summaries');
  await page.getByRole('button', { name: 'Check again' }).click();
  await expect(page.getByRole('heading', { name: 'Progress needs a database' })).toHaveCount(0);
});

test('a disabled account is told so, and a second registration is refused', async ({ page, request }) => {
  const email = someone();
  await madeByOwner(request, email, { disableUser: true });
  await signIn(page, email);
  await expect(page.getByText('This account has been disabled.')).toBeVisible();
  await fillRegister(page, email);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('This email already has an account.')).toBeVisible();
});

test('learning data and profile answers are never sent, and survive sign-in and sign-out', async ({ page, request }) => {
  const MARK = 'PRIVATE-LEARNING-MARK';
  const sent: string[] = [];
  page.on('request', (r) => sent.push(`${r.url()} ${r.postData() ?? ''}`));
  await page.goto('/');
  await page.evaluate((m) => {
    localStorage.setItem('odyssey:program:test', m);
    localStorage.setItem('odyssey:project-journal', JSON.stringify({ m }));
  }, MARK);
  const work = () =>
    page.evaluate(() => Object.fromEntries(['odyssey:program:test', 'odyssey:project-journal'].map((k) => [k, localStorage.getItem(k)])));
  const before = await work();
  await join(page, request, someone());
  await page.goto('/#/account');
  await page.reload();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Practise software engineering. Watch every line run.' })).toBeVisible();
  expect(await work()).toEqual(before);
  expect(sent.filter((s) => s.includes(MARK))).toEqual([]);
  expect(sent.filter((s) => /98765|Anna(\+|%20| )University/.test(s))).toEqual([]);
  expect(sent.some((s) => s.includes('accounts:signUp'))).toBe(true);
});

test('keyboard: the password toggle and the form work without a mouse', async ({ page }) => {
  await page.goto('/#/account');
  await page.getByLabel('Email').focus();
  await page.keyboard.type('nobody@example.com');
  await page.keyboard.press('Tab');
  await page.keyboard.type('wrong-password');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(page.getByText('do not match an account')).toBeVisible();
});

for (const [width, height] of [
  [1493, 842],
  [768, 1024],
  [375, 667],
] as const) {
  test(`fits, and passes axe in both themes, at ${String(width)}`, async ({ page, request }, info) => {
    await page.setViewportSize({ width, height });
    const look = async (name: string) => {
      for (const theme of ['dark', 'light']) {
        await page.evaluate(async (t) => {
          document.documentElement.dataset['theme'] = t;
          // Colours fade over a moment; measure them once they have arrived.
          await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined)));
        }, theme);
        expect(await axe(page), `${name} ${theme}`).toEqual([]);
        await page.screenshot({ path: info.outputPath(`${name}-${theme}.png`) });
        // The pages scroll inside themselves: take the rest of a long one too.
        const more = await page.evaluate(() => {
          const el = document.querySelector<HTMLElement>('.index, .door__main, .pg');
          if (el === null || el.scrollHeight <= el.clientHeight + 1) return false;
          el.scrollTop = el.clientHeight * 0.9;
          return true;
        });
        if (more) {
          await page.screenshot({ path: info.outputPath(`${name}-${theme}-2.png`) });
          await page.evaluate(() => document.querySelector('.index, .door__main, .pg')?.scrollTo(0, 0));
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    };
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const [path, title] of [
      ['', 'Practise software engineering. Watch every line run.'],
      ['account', 'Sign in'],
      ['account/register', 'Create your account'],
      ['account/reset', 'Reset your password'],
      ['terms', 'Terms and privacy'],
    ] as const) {
      await page.goto(`/#/${path}`);
      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
      await look(path === '' ? 'landing' : path.replace('/', '-'));
    }
    const email = someone();
    await register(page, email);
    await look('confirm');
    await request.get(await link(request, email, 'VERIFY_EMAIL'));
    await page.getByRole('button', { name: 'I have confirmed it' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Share your progress?' })).toBeVisible();
    await look('share');
    await answer(page);
    await expect(page.getByRole('heading', { name: 'Solve your first problem' })).toBeVisible();
    await look('home-new');
    await page.evaluate(() => {
      const ids = ['lc182', 'lc1211', 'lc586', 'lc2356', 'lc511'];
      const attempts = Array.from({ length: 90 }, (_, i) => ({
        studio: 'sql',
        problemId: ids[i % 5],
        language: null,
        at: new Date(Date.now() - (i < 8 ? i : i * 3.7) * 86_400_000).toISOString(),
        timeMs: 60_000,
        hintsUsed: 0,
        verdict: i % 3 === 0 ? 'failed' : 'passed',
        mode: 'untimed',
      })).reverse();
      localStorage.setItem('odyssey:attempts', JSON.stringify({ version: 1, attempts }));
    });
    await page.reload();
    await expect(page.getByRole('link', { name: 'Continue' })).toBeVisible();
    await look('home');
    for (const path of ['profile', 'profile/edit', 'account']) {
      await page.goto(`/#/${path}`);
      await expect(page.getByRole('heading', { level: 1, name: path === 'profile/edit' ? 'Edit your profile' : 'Asha Test' })).toBeVisible();
      await look(path.replace('/', '-'));
    }
  });
}

/** Yesterday's solve, so that today's makes two. */
const solvedYesterday = (page: Page) =>
  page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.startsWith('firebase:authUser:')) ?? '';
    const by = (JSON.parse(localStorage.getItem(key) ?? '{}') as { uid: string }).uid;
    const attempts = [{ studio: 'sql', problemId: 'lc1211', language: null, at: new Date(Date.now() - 86_400_000).toISOString(), timeMs: 1, hintsUsed: 0, verdict: 'passed', mode: 'untimed', by }];
    localStorage.setItem('odyssey:attempts', JSON.stringify({ version: 1, attempts }));
    dispatchEvent(new Event('odyssey:attempts-changed'));
  });
const submit = async (page: Page, sql: string, says: RegExp) => {
  await showCodePane(page);
  await setEditor(page, sql);
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: says }).first()).toBeVisible({ timeout: 60_000 });
};

test('the streak: the first problem solved in a day lights the fire, once, and it plays to its end', async ({ page, request }, info) => {
  await join(page, request, someone());
  await page.goto('/#/sql/problem-lc182');
  await expect(page.locator('.pbar__title')).toBeVisible({ timeout: 30_000 });
  await solvedYesterday(page);
  const chip = page.locator('.fire');
  await expect(chip).toHaveAccessibleName('Streak: 1 day. Solve one problem today.');
  const party = page.getByRole('dialog', { name: /day streak/ });
  const go = party.getByRole('button', { name: 'Keep going' });

  // A wrong answer lights nothing.
  await submit(page, 'SELECT 1 AS email', /./);
  await page.waitForTimeout(2_500);
  await expect(party).toHaveCount(0);
  await expect(chip).toHaveAccessibleName(/^Streak: 1 day\./);

  await submit(page, emailDuplicates.reference, /./);
  await expect(party).toBeVisible({ timeout: 60_000 });
  const started = Date.now();
  // It fills the window, and neither Escape nor a press ends it early.
  expect(await party.evaluate((el) => [el.clientWidth, el.clientHeight])).toEqual([1493, 842]);
  for (let i = 0; Date.now() - started < 1_800; i++) {
    await page.keyboard.press('Escape');
    await page.mouse.click(20, 20);
    await expect(party).toBeVisible();
    await expect(go).toBeHidden();
    await page.screenshot({ path: info.outputPath(`fire-${String(i).padStart(2, '0')}.png`) });
  }
  await expect(go).toBeVisible({ timeout: 10_000 });
  await expect(go).toBeFocused();
  await expect(party.locator('.party__n-is')).toHaveText('2');
  await expect(party.locator('.party__week [data-on]')).toHaveCount(2);
  await page.screenshot({ path: info.outputPath('fire-end.png') });
  expect(await axe(page)).toEqual([]);
  await go.click();
  await expect(party).toHaveCount(0);
  await expect(chip).toHaveAccessibleName('Streak: 2 days. Today is done.');

  // Solved again the same day, also after a reload: the fire has had its moment.
  await page.reload();
  await expect(page.locator('.pbar__title')).toBeVisible({ timeout: 30_000 });
  await submit(page, emailDuplicates.reference, /./);
  await page.waitForTimeout(4_000);
  await expect(party).toHaveCount(0);

  // Pressing the fire shows the finished picture, which can be left at once.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [w, h] of [[1493, 842], [768, 1024], [375, 667]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.screenshot({ path: info.outputPath(`bar-${String(w)}.png`) });
    await chip.click();
    await expect(go).toBeVisible();
    await expect(go).toBeInViewport({ ratio: 1 });
    expect(await party.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    expect(await axe(page), String(w)).toEqual([]);
    await page.screenshot({ path: info.outputPath(`still-${String(w)}.png`) });
    await page.keyboard.press('Escape');
    await expect(party).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});
