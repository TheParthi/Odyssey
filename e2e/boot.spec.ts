import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * The screens that have to work when the application does not.
 *
 * Every other error state in Odyssey is a React component, which means it needs the bundle to
 * have loaded and React to be running. These two do not: one is inline in `index.html` and the
 * other is a `<noscript>`. They are the only things standing between a learner and a white page,
 * and a white page is the one failure mode that tells you nothing at all.
 *
 * `Q-G2` — every error state names a next action — applies hardest here, because this is the
 * state in which the product cannot explain itself any other way.
 */
test.describe('when the application itself does not load', () => {
  test('the page says so, and offers something to press', async ({ page }) => {
    // Block the entry module. This is what a dropped connection mid-download looks like, and
    // what a script-blocking extension looks like: the HTML arrives, the JavaScript does not.
    await page.route(/\/assets\/.*\.js$/, (route) => route.abort());
    await page.goto('/');

    const fallback = page.locator('#boot-failed');
    await expect(fallback).toBeVisible({ timeout: 30_000 });
    await expect(fallback).toContainText('Odyssey did not start');
    // The two things it must say: the work is safe, and what to do next.
    await expect(fallback).toContainText("browser's own storage");
    await expect(fallback).toContainText('Reload the page');
    await expect(fallback.getByRole('button', { name: 'Reload Odyssey' })).toBeVisible();
  });

  test('it passes the same accessibility bar as the rest of the product', async ({ page }) => {
    // It is inline HTML with inline styles, outside the design system and outside the token
    // lint, which makes it exactly the kind of screen that quietly fails contrast. Held to the
    // same conformance target as every other screen: wcag2a + wcag2aa + wcag21a + wcag21aa,
    // nothing disabled.
    await page.route(/\/assets\/.*\.js$/, (route) => route.abort());
    await page.goto('/');
    await expect(page.locator('#boot-failed')).toBeVisible({ timeout: 30_000 });
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(
      result.violations.map((v) => `${v.id}: ${v.nodes.length} node(s) — ${v.help}`),
    ).toEqual([]);
  });

  test('a normal load never shows it', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: /Open the SQL studio/ })).toBeVisible({
      timeout: 60_000,
    });
    await expect(page.locator('#boot-failed')).toBeHidden();
    // And the watchdog has been told to stand down, so it cannot fire later over a working page.
    await expect(page.locator('html')).toHaveAttribute('data-booted', 'yes');
  });

  test('without scripting it explains why there is no such version', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const plain = await context.newPage();
    await plain.goto('/');
    // `<noscript>` content is real DOM only when scripting is off, which is why this test needs
    // its own context rather than the shared `page`. Located by text rather than by role:
    // Chromium parses the element but does not expose its contents in the accessibility tree,
    // so `getByRole('heading')` finds nothing here even though the heading is on screen.
    await expect(plain.locator('noscript h1')).toContainText('Odyssey needs JavaScript.');
    await expect(plain.locator('noscript p')).toContainText('runs a database engine');
    await context.close();
  });
});
