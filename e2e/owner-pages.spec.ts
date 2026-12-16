import { expect, test, type Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { activate, openLeftTab, setEditor, showCodePane } from './actions.js';

/**
 * The compiler, the Git page and the solutions of the design interviews, as a learner uses them.
 */
const output = (page: Page) => page.locator('.comp__out');

test.describe('the compiler', () => {
  const programs = [
    ['Python', 'name = input()\nprint("Hello " + name)'],
    ['Java', 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner in = new Scanner(System.in);\n    System.out.println("Hello " + in.nextLine());\n  }\n}'],
    ['C++', '#include <iostream>\nint main() {\n  std::string n;\n  std::cin >> n;\n  std::cout << "Hello " << n;\n}'],
    ['JavaScript', 'console.log("Hello " + readline())'],
  ] as const;
  for (const [name, source] of programs) {
    test(`runs ${name} and gives it the typed input`, async ({ page }, info) => {
      // The compiled languages are checked once: what differs between the projects is the layout.
      test.skip(name !== 'JavaScript' && info.project.name !== 'desktop-1280', 'compiled languages run on desktop only');
      test.setTimeout(180_000);
      await page.goto('/#/programming');
      await activate(page.getByRole('button', { name, exact: true }), page);
      await setEditor(page, source, `Your ${name} program`);
      await activate(page.getByRole('tab', { name: 'Input' }), page);
      await page.locator('#comp-stdin').fill('Ana');
      await activate(page.getByRole('button', { name: 'Run', exact: true }), page);
      await expect(output(page)).toContainText('Hello Ana', { timeout: 150_000 });
      await expect(page.locator('.comp__end')).toHaveAttribute('data-end', 'finished');
    });
  }

  test('shows an error in the program, and stops one that never ends', async ({ page }) => {
    await page.goto('/#/programming');
    await activate(page.getByRole('button', { name: 'JavaScript', exact: true }), page);
    await setEditor(page, 'console.log("before");\nnothing.here;', 'Your JavaScript program');
    await activate(page.getByRole('button', { name: 'Run', exact: true }), page);
    await expect(page.locator('.comp__text--bad').first()).toContainText('nothing');
    await setEditor(page, 'while (true) {}', 'Your JavaScript program');
    await activate(page.getByRole('button', { name: 'Run', exact: true }), page);
    await activate(page.getByRole('button', { name: 'Stop', exact: true }), page);
    await expect(page.locator('.comp__end')).toHaveAttribute('data-end', 'stopped');
  });
});

test.describe('the Git page', () => {
  test('Git and Tools opens on it, and typed commands do the exercise', async ({ page }) => {
    await page.goto('/#/engineering');
    await expect(page).toHaveURL(/#\/engineering\/git$/, { timeout: 30_000 });
    const prompt = page.getByRole('textbox', { name: 'Command' });
    for (const c of ['write menu.txt Soup 5', 'git add menu.txt', 'git commit -m "First menu"', 'git log']) {
      await prompt.fill(c);
      await prompt.press('Enter');
    }
    await expect(page.getByText('Done. What you learned')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Last save' })).toContainText('Soup 5');
    await expect(page.locator('.gitp__commit')).toHaveCount(1);
    await activate(page.getByRole('button', { name: 'Undo', exact: true }), page);
    await expect(page.getByText('Step 4 of 4')).toBeVisible();
  });

  test('walks through a conflict to a save that joins both lines', async ({ page }) => {
    await page.goto('/#/engineering/git');
    await activate(page.getByRole('button', { name: /Both changed the same thing/ }), page);
    const step = page.getByRole('button', { name: 'Do this step' });
    await activate(step, page);
    await expect(page.getByRole('region', { name: 'Your folder' })).toContainText('<<<<<<< main');
    for (let i = 0; i < 4; i++) await activate(step, page);
    await expect(page.locator('.gitp__commit[data-merge]')).toHaveCount(1);
    await expect(page.getByText('Done. What you learned')).toBeVisible();
  });
});

test.describe('the solution of a design interview', () => {
  test('explains every part, and plays the design step by step', async ({ page }) => {
    await page.goto('/#/system-design/interview-sdi-02');
    await expect(page.getByRole('tab', { name: 'Requirements', exact: true })).toBeVisible({ timeout: 30_000 });
    await openLeftTab(page, 'Solution');
    await expect(page.locator('.isol__part')).toHaveCount(7);
    await expect(page.locator('.isol__part').filter({ hasText: 'Delivery queue' })).toContainText('Without it');
    await activate(page.getByRole('button', { name: 'Watch: A customer is switched off' }), page);
    const sim = page.getByRole('region', { name: 'Simulation of Design Webhook' });
    await expect(sim.locator('canvas.simws__canvas')).toBeVisible();
    const next = sim.getByRole('button', { name: 'Next step' });
    await activate(next, page);
    await activate(next, page);
    await expect(sim.locator('.simws__say')).toContainText('Nothing answers for 10 seconds');
    await expect(sim.getByRole('region', { name: 'Explanation' })).toContainText('Toy shop');
    await activate(sim.getByRole('button', { name: 'Back to the problem' }), page);
    await expect(sim).toHaveCount(0);
  });
});

test.describe('writing one part of a design in code', () => {
  const open = async (page: Page, id: string) => {
    await page.addInitScript(() => localStorage.setItem('odyssey:ide:v1:language', 'javascript'));
    await page.goto(`/#/system-design/interview-${id}`);
    await expect(page.getByRole('tab', { name: 'Requirements', exact: true })).toBeVisible({ timeout: 30_000 });
    await openLeftTab(page, 'Code it');
  };
  const press = (page: Page, name: string) => activate(page.getByRole('button', { name, exact: true }).filter({ visible: true }).first(), page);
  /** On a phone the results come up as a sheet over the editor; a learner closes it to go on. */
  const closeSheet = async (page: Page) => {
    const sheet = page.getByRole('dialog', { name: 'Tests' });
    if (await sheet.isVisible()) await activate(sheet.getByRole('button', { name: 'Close' }), page);
    await expect(sheet).toHaveCount(0);
  };
  const right = `function solve({ top, requests }) {
  const n = {};
  return requests.map(({ song }) => {
    n[song] = (n[song] || 0) + 1;
    return Object.keys(n).sort((a, b) => n[b] - n[a] || (a < b ? -1 : 1)).slice(0, top);
  });
}`;

  test('a wrong answer is refused, the right one is accepted, and the learner’s own code plays', async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, 'sdi-04');
    await expect(page.getByText('This is extra practice.')).toBeVisible();
    await showCodePane(page);
    await setEditor(page, right.replace('n[b] - n[a]', 'n[a] - n[b]'), 'Your solution');
    await press(page, 'Submit');
    await expect(page.getByText('Wrong answer', { exact: false }).filter({ visible: true }).first()).toBeVisible({ timeout: 30_000 });
    await closeSheet(page);
    await setEditor(page, right, 'Your solution');
    await press(page, 'Submit');
    await expect(page.getByText('Accepted', { exact: false }).filter({ visible: true }).first()).toBeVisible({ timeout: 30_000 });
    await closeSheet(page);
    await press(page, 'Simulate');
    const sim = page.getByRole('region', { name: /^Simulation of/ });
    await expect(sim.locator('canvas.simws__canvas')).toBeVisible({ timeout: 30_000 });
    await expect(sim.getByRole('slider', { name: 'Step' })).toBeEnabled({ timeout: 60_000 });
    await sim.getByRole('slider', { name: 'Step' }).press('End');
    await expect(sim.locator('.simws__say')).toContainText('Finished. All 6 answers are right.');
  });

  test('the solution can be watched, and the drawing is kept when the learner goes back to it', async ({ page }) => {
    await open(page, 'sdi-01');
    await press(page, 'Show the solution now');
    await press(page, 'Watch this code work');
    const sim = page.getByRole('region', { name: /^Simulation of/ });
    await expect(sim.getByRole('slider', { name: 'Step' })).toBeEnabled({ timeout: 60_000 });
    await sim.getByRole('slider', { name: 'Step' }).press('End');
    await expect(sim.locator('.simws__say')).toContainText(/Finished\. All \d+ answers are right\./);
    await activate(sim.getByRole('button', { name: 'Back to the problem' }), page);
    await openLeftTab(page, 'Requirements');
    await showCodePane(page);
    await expect(page.getByRole('textbox', { name: 'Your solution' })).toHaveCount(0);
  });
});

test.describe('the new pages are accessible', () => {
  for (const scheme of ['dark', 'light'] as const) {
    test(`compiler, Git page, solution and its simulation, ${scheme}`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      const check = async (where: string) => {
        const found = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(found.violations.map((v) => `${where}: ${v.id} ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), where).toBeLessThanOrEqual(0);
      };
      await page.goto('/#/programming');
      await expect(page.locator('.comp .cm-editor')).toBeVisible({ timeout: 30_000 });
      await check('compiler');
      await page.goto('/#/engineering/git');
      await activate(page.getByRole('button', { name: /Both changed the same thing/ }), page);
      await activate(page.getByRole('button', { name: 'Do this step' }), page);
      await check('git');
      await page.goto('/#/system-design/interview-sdi-17');
      await expect(page.getByRole('tab', { name: 'Requirements', exact: true })).toBeVisible({ timeout: 30_000 });
      await openLeftTab(page, 'Solution');
      await check('solution');
      await activate(page.getByRole('button', { name: /^Watch: Two people/ }), page);
      await activate(page.getByRole('button', { name: 'Next step' }), page);
      await check('simulation');
      await activate(page.getByRole('button', { name: 'Back to the problem' }), page);
      await openLeftTab(page, 'Code it');
      await check('code it');
      await activate(page.getByRole('button', { name: 'Show the solution now' }), page);
      await activate(page.getByRole('button', { name: 'Watch this code work' }), page);
      await expect(page.locator('canvas.simws__canvas')).toBeVisible({ timeout: 30_000 });
      await check('the code at work');
    });
  }
});
