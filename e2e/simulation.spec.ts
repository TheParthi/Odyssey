import { expect, test, type Page } from '@playwright/test';

/**
 * The simulation workspace in all four studios: it opens on a real run, its controls move one
 * step at a time, the last step gives the answer, and closing it returns to the problem.
 */
const CASES = [
  { name: 'a sort, as pillars', route: 'dsa/problem-t0467', open: 'Simulate optimal', told: /The answer is 1, 2, 5, 5, 6, 9\./, answer: /The code returns \[1,2,5,5,6,9\]\./ },
  { name: 'a stack', route: 'dsa/problem-t0102', open: 'Simulate optimal', told: /The answer is/, answer: /The code returns/ },
  { name: 'a tree', route: 'dsa/problem-t0005', open: 'Simulate optimal', told: /The answer is/, answer: /The code returns/ },
  { name: 'a SQL query', route: 'sql/problem-lc577', open: 'Simulate this solution', told: /This is the answer: 4 rows\./, answer: /This is the answer: 4 rows\./ },
  { name: 'a System Design solution', route: 'system-design/problem-sd-005', open: 'Simulate this solution', told: null, answer: /The code returns/ },
  { name: 'a Low-Level Design', route: 'lld/problem-lld-01', open: 'Simulate this solution', told: null, answer: /The program gives back/ },
] as const;

async function openSimulation(page: Page, route: string, button: string) {
  await page.goto(`/#/${route}`);
  await page.getByRole('tab', { name: 'Solution', exact: true }).click();
  const gate = page.getByRole('button', { name: 'Show the solution now' });
  const open = page.getByRole('button', { name: button, exact: true });
  await expect(gate.or(open).first()).toBeVisible();
  if (await gate.isVisible()) await gate.click();
  await open.click();
  const sim = page.getByRole('region', { name: /^Simulation of/ });
  await expect(sim.locator('canvas')).toBeVisible({ timeout: 100_000 });
  return sim;
}

for (const c of CASES) {
  test(`${c.name}: opens, steps both ways, ends with the answer, and closes`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const sim = await openSimulation(page, c.route, c.open);
    const count = sim.locator('.simws__count');
    const say = sim.locator('.simws__say');
    await expect(count).toContainText('Step 1 of');
    await sim.getByRole('button', { name: 'Next step' }).click();
    await expect(count).toContainText('Step 2 of');
    await expect(say).not.toBeEmpty();
    await sim.getByRole('button', { name: 'Previous step' }).click();
    await expect(count).toContainText('Step 1 of');
    await sim.getByRole('button', { name: 'Play', exact: true }).click();
    await expect(count).not.toContainText('Step 1 of', { timeout: 10_000 });
    await sim.getByRole('button', { name: 'Pause' }).click();
    await sim.getByRole('slider', { name: 'Step' }).press('End');
    if (c.told !== null) {
      // Explained first: the goal and the idea stand beside the picture, and no code is shown.
      await expect(sim.getByRole('button', { name: 'Explain simply' })).toHaveAttribute('aria-pressed', 'true');
      await expect(sim.getByRole('heading', { name: 'What we want' })).toBeVisible();
      await expect(sim.getByRole('heading', { name: 'How we do it' })).toBeVisible();
      await expect(sim.locator('.simws__line')).toHaveCount(0);
      await expect(sim.getByText(c.told)).toBeVisible();
      await sim.getByRole('button', { name: 'Show the code', exact: true }).click();
      await expect(sim.locator('.simws__line').first()).toBeVisible();
      // The chosen language is run afresh; its steps start from the first one.
      await expect(count).toContainText('Step 1 of', { timeout: 100_000 });
      await sim.getByRole('slider', { name: 'Step' }).press('End');
    }
    await expect(sim.getByText(c.answer)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.keyboard.press('Escape');
    await expect(sim).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
