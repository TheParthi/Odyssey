import { expect, test } from '@playwright/test';
import { activate, showCodePane } from './actions.js';

/**
 * The "Build your own design" canvas on an interview prompt page, in a real browser: the starter
 * is checked on open, a replica change breaks capacity and names the component, the failure lab
 * re-checks, and Reset returns to the starter. Statuses come from the engine's check().
 */
test.describe('the System Design design canvas', () => {
  test('checks the starter, breaks a target, runs a failure, resets', async ({ page }) => {
    await page.goto('/#/system-design/interview-sdi-01');
    await page.evaluate(() => localStorage.removeItem('odyssey:sd-canvas:v1:sdi-01'));
    await page.reload();
    // The canvas is the right half of the prompt page (the bench); below 768 it is under Code.
    await expect(page.locator('.plyt__bar')).toBeVisible({ timeout: 30_000 });
    await showCodePane(page);
    await expect(page.getByRole('heading', { name: 'Build your own design', level: 3 })).toBeVisible();
    // It opens on an empty board: the users, and the guide asking for the first part.
    await expect(page.locator('.sds-node')).toHaveCount(1);
    await activate(page.getByRole('button', { name: 'Show a finished design' }), page);
    await activate(page.getByText('All the numbers and settings'), page);
    const capacity = page.locator('ol[aria-label="Verdicts"] > li[data-target="capacity"]');
    await expect(capacity).toHaveAttribute('data-status', 'met');

    const replicas = page.locator('input[name="replicas-app"]');
    await replicas.fill('1');
    await expect(capacity).toHaveAttribute('data-status', 'not-met');
    await expect(capacity).toContainText('Component: Redirect service');
    await expect(page.locator('.sdc-node[data-component="app"]')).toHaveAttribute('data-state', 'saturated');

    await activate(page.getByRole('button', { name: 'Run this failure' }), page);
    await expect(page.getByText('What if:')).toBeVisible();

    await activate(page.getByRole('button', { name: 'Show a finished design' }), page);
    await expect(replicas).toHaveValue('16');
    await expect(capacity).toHaveAttribute('data-status', 'met');

    // Nothing on the page scrolls sideways; wide parts scroll inside their own boxes.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('builds a design on the empty board: add, connect, send traffic, follow the guide, switch a part off', async ({ page }) => {
    await page.goto('/#/system-design/interview-sdi-08');
    await expect(page.locator('.plyt__bar')).toBeVisible({ timeout: 30_000 });
    await showCodePane(page);
    const guide = page.locator('.sds-coach__say');
    await expect(guide).toHaveText('Add the first part: something to receive the requests.');
    await activate(page.getByRole('button', { name: /^Add Gateway\./ }), page);
    // Nothing joins the users to it yet: connect them with the two presses a keyboard or a phone uses.
    await expect(guide).toHaveText('Connect Host agents pushing metrics to the first part.');
    await activate(page.getByRole('button', { name: 'Connect Host agents pushing metrics to another part' }), page);
    await activate(page.locator('.sds-node[data-part="ingest"] .sds-node__main'), page);
    await expect(page.locator('.sds-share')).toHaveCount(1);
    // The part just added stays picked, so each new part follows the one before it.
    await expect(page.locator('.sds-node[data-part="ingest"]')).toHaveAttribute('data-picked', 'true');
    for (const name of ['Queue', 'App server', 'Database']) await activate(page.getByRole('button', { name: new RegExp(`^Add ${name}\\.`) }), page);
    await expect(page.locator('.sds-share')).toHaveCount(4);
    await activate(page.getByRole('button', { name: 'Send traffic' }), page);
    await expect(page.locator('.sds-node[data-state="saturated"]').first()).toBeVisible();
    for (let i = 0; i < 12 && (await guide.innerText()) !== 'Your design meets every goal.'; i++) await activate(page.locator('.sds-coach button'), page);
    await expect(guide).toHaveText('Your design meets every goal.');
    await expect(page.locator('.sds-goals li:not([data-status="met"])')).toHaveCount(0);
    await activate(page.getByRole('button', { name: 'Switch it off' }), page);
    await expect(page.getByText('Users still get their answer: the work for Database waits in the queue before it.')).toBeVisible();
    // The board is kept for next time.
    await page.reload();
    await showCodePane(page);
    await expect(page.locator('.sds-node')).toHaveCount(5, { timeout: 30_000 });
  });
});
