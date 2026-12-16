import { expect, test, type Page } from '@playwright/test';
import { activate, expandAll, openLeftTab, showCodePane } from './actions.js';

/**
 * The System Design problem bank (`#/system-design/bank`, `#/system-design/problem-sd-NNN`), in a
 * real browser.
 *
 * Expected values are worked out by hand from sd-001 (Calculate System Availability). Its sample is
 * a series chain: load balancer 0.9999, an app tier of two 0.99 copies in parallel, and a database
 * at 0.999. The app tier is 1 − 0.01 × 0.01 = 0.9999. The chain is 0.9999 × 0.9999 × 0.999 =
 * 0.99980001 × 0.999 = 0.99880020999, which shows as 0.998800. The trace has three steps: the app tier, the checkout
 * chain, then the whole system.
 */
/**
 * The page's Run is the learner's own code now, so the reference run lives under Solution, behind
 * the same gate as every other reference.
 */
async function openReference(page: Page) {
  await openLeftTab(page, 'Solution');
  const show = page.getByRole('button', { name: 'Show the solution now' });
  if (await show.isVisible()) await activate(show, page);
}

/** Three learners' answers to sd-001, each written its own way. */
const OWN_JAVA = `import java.util.*;
public final class Solution {
  public static Object solve(Object input) { return calculate(Json.map(input)); }
  private static double calculate(Map<String, Object> block) {
    String kind = Json.str(block.get("kind"));
    if ("component".equals(kind)) {
      double availability = Json.num(block.get("availability"));
      return availability;
    }
    double result = 1.0;
    for (Object part : Json.list(block.get("parts"))) {
      double a = calculate(Json.map(part));
      result *= "series".equals(kind) ? a : 1.0 - a;
    }
    if ("series".equals(kind)) return result;
    return 1.0 - result;
  }
}`;
const OWN_CPP = `#include "odyssey.hpp"
double calculate(const odyssey::Value& block) {
  std::string kind = odyssey::str(odyssey::at(block, "kind"));
  if (kind == "component") return odyssey::num(odyssey::at(block, "availability"));
  double result = 1;
  for (const odyssey::Value& part : odyssey::items(odyssey::at(block, "parts"))) {
    double a = calculate(part);
    result *= kind == "series" ? a : 1 - a;
  }
  if (kind == "series") return result;
  return 1 - result;
}
odyssey::Value solve(const odyssey::Value& input) { return odyssey::num_value(calculate(input)); }`;
const OWN_PYTHON = 'def solve(block):\n    if block["kind"] == "component":\n        return block["availability"]\n    result = 1\n    for part in block["parts"]:\n        a = solve(part)\n        result *= a if block["kind"] == "series" else 1 - a\n    return result if block["kind"] == "series" else 1 - result\n';

test.describe('the System Design bank', () => {
  test('lists all 150 problems and the 18 prompts, and narrows by search, with an empty state', async ({ page }) => {
    await page.goto('/#/system-design/bank');
    await expect(page.getByRole('heading', { name: 'System Design problem bank', level: 2 })).toBeVisible({ timeout: 30_000 });
    const group = (name: string) => page.locator('.lgroup').filter({ has: page.locator('h3', { hasText: name }) });
    await expandAll(page);
    await expect(group('Implementation problems').locator('.lrow__open')).toHaveCount(150);
    await expect(group('Interview prompts').locator('.lrow__open')).toHaveCount(18);
    await page.getByLabel('Search titles').fill('Calculate System Availability');
    await expect(group('Implementation problems').locator('.lrow__open')).toHaveCount(1);
    await page.getByLabel('Search titles').fill('zzz no such problem');
    await expect(page.locator('.lrow__open')).toHaveCount(0);
    await expect(page.getByText('No problem matches these filters.')).toBeVisible();
  });

  test('a problem page shows its credit and steps through the sample run', async ({ page }) => {
    await page.goto('/#/system-design/problem-sd-001');
    await expect(page.getByRole('heading', { name: 'Calculate System Availability', level: 2 })).toBeVisible({ timeout: 30_000 });
    // The credit paragraph moved to the Credits page (owner, 2026-12-11); what is and is not
    // claimed about the source is stated there, and the problem keeps one neutral line to it.
    await activate(page.getByText('Where this problem comes from'), page);
    await expect(page.getByRole('link', { name: 'Sources and credits' }).first()).toHaveAttribute('href', '#/credits/sd-checklist');
    await openReference(page);
    await activate(page.getByRole('button', { name: 'Run the reference' }), page);
    await expect(page.locator('.sprob__out')).toHaveText(/^0\.99880020999/);
    await expect(page.getByText('Step 1 of 3')).toBeVisible();
    await expect(page.getByText(/^app tier is a parallel group of 2: availability 0\.999900/)).toBeVisible();
    await activate(page.getByRole('button', { name: 'Next', exact: true }), page);
    await activate(page.getByRole('button', { name: 'Next', exact: true }), page);
    await expect(page.getByText('Step 3 of 3')).toBeVisible();
    await expect(page.getByText(/^Whole system: 0\.998800/)).toBeVisible();
    await activate(page.getByRole('group', { name: 'Step controls' }).getByRole('button', { name: 'Reset', exact: true }), page);
    await expect(page.getByText('Step 1 of 3')).toBeVisible();
    await expect(page.locator('[role="alert"]')).toHaveCount(0);
  });

  for (const [id, label, code] of [['java', 'Java', OWN_JAVA], ['cpp', 'C++', OWN_CPP], ['python', 'Python', OWN_PYTHON]] as const) {
    test(`Simulate plays the learner's own ${label} code over the system`, async ({ page }) => {
      test.setTimeout(150_000);
      await page.addInitScript((lang) => localStorage.setItem('odyssey:ide:v1:language', lang), id);
      await page.goto('/#/system-design/problem-sd-001');
      await expect(page.locator('.pbar__title')).toBeVisible({ timeout: 30_000 });
      await showCodePane(page);
      await page.getByRole('textbox', { name: 'Your solution' }).fill(code);
      await activate(page.getByRole('button', { name: 'Simulate', exact: true }).filter({ visible: true }).first(), page);
      const sim = page.getByRole('region', { name: /^Simulation of/ });
      await expect(sim.getByText(`Your ${label} code`)).toBeVisible();
      const step = sim.getByRole('slider', { name: 'Step' });
      await expect(step).toBeEnabled({ timeout: 120_000 });
      await expect(sim.getByText('Number it gave back')).toBeVisible();
      await step.press('End');
      await expect(sim.getByText(/Finished\. checkout, the whole system, is up 0\.9988/).first()).toBeVisible();
    });
  }

  test('broken JSON is refused with a message, not a blank result', async ({ page }) => {
    await page.goto('/#/system-design/problem-sd-001');
    await expect(page.getByRole('heading', { name: 'Calculate System Availability', level: 2 })).toBeVisible({ timeout: 30_000 });
    await openReference(page);
    await page.getByLabel('Input (JSON)').fill('{ "kind": ');
    await activate(page.getByRole('button', { name: 'Run the reference' }), page);
    await expect(page.locator('[role="alert"]').first()).toContainText('not valid JSON');
  });

  test('an unknown problem says so and offers the way back', async ({ page }) => {
    await page.goto('/#/system-design/problem-sd-999');
    await expect(page.getByRole('button', { name: 'Open the bank' })).toBeVisible({ timeout: 30_000 });
  });

  // Opening the studio IS opening the bank now (the learning mandate §14): its address resolves
  // there, and Back leaves the studio rather than bouncing through the redirect.
  test('opening the System Design studio lands on the bank, and Back leaves the studio', async ({ page }) => {
    await page.goto('/#/');
    await page.goto('/#/system-design');
    await expect(page).toHaveURL(/#\/system-design\/bank$/, { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: /System Design/i }).first()).toBeVisible({ timeout: 30_000 });
    await page.goBack();
    await expect(page).toHaveURL(/#\/$/);
  });
});
