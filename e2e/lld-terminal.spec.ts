import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { activate, setEditor } from './actions.js';

/**
 * A low-level design as a machine-coding round is held: the learner's own program of several
 * classes, run in a terminal and typed into; and the whole solution, in the same terminal.
 */
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1280) < 768;
const line = (page: Page) => page.getByRole('textbox', { name: 'Type a line, then press Enter' });

async function type(page: Page, text: string) {
  await expect(line(page)).toBeEditable({ timeout: 90_000 });
  await line(page).fill(text);
  await line(page).press('Enter');
}

async function open(page: Page, id: string, language: string) {
  await page.addInitScript((l) => localStorage.setItem('odyssey:ide:v1:language', l), language);
  await page.goto(`/#/lld/problem-${id}`);
  await expect(page.locator('.pbar__title')).toBeVisible({ timeout: 30_000 });
}

async function addFile(page: Page, name: string, code: string) {
  await page.getByRole('button', { name: 'New file' }).click();
  await page.getByLabel('New file name').fill(name);
  await page.getByRole('button', { name: 'Add file' }).click();
  // Replace the new file's starter the way a learner does (select all, then type), not with
  // `fill`. `fill` selects through the DOM and inserts in the same task; a CodeMirror editor
  // created a moment earlier sometimes still holds its own selection at 0-0 then, so the code
  // went in ahead of the stub `public class X {}` and javac saw the class twice.
  await setEditor(page, code, `Your program, ${name}`);
}

const MAIN = `package club;
import club.service.MemberService;
import java.util.Scanner;
public class Main {
  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    MemberService members = new MemberService();
    while (true) {
      System.out.print("1 join, 2 count, 3 leave: ");
      int choice = in.nextInt();
      if (choice == 3) break;
      if (choice == 1) {
        System.out.print("Name: ");
        System.out.println(members.join(in.next()));
      } else System.out.println(members.count() + " members at " + (System.currentTimeMillis() > 0 ? "now" : "never"));
    }
    System.out.println("Bye");
  }
}
`;

test.describe('LLD: your own program in a terminal', () => {
  test('Java: Main, service, repository and entity in packages, typed into step by step', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1280', 'One viewport is enough to prove the compiled path.');
    test.setTimeout(180_000);
    await open(page, 'lld-01', 'java');
    await page.getByRole('textbox', { name: 'Your program' }).fill(MAIN);
    await addFile(page, 'MemberService.java', 'package club.service;\nimport club.entity.Member;\nimport club.repository.MemberRepository;\npublic class MemberService {\n  private final MemberRepository all = new MemberRepository();\n  public String join(String name) { all.save(new Member(name)); return name + " joined"; }\n  public int count() { return all.size(); }\n}\n');
    await addFile(page, 'MemberRepository.java', 'package club.repository;\nimport club.entity.Member;\nimport java.util.*;\npublic class MemberRepository {\n  private final List<Member> all = new ArrayList<>();\n  public void save(Member m) { all.add(m); }\n  public int size() { return all.size(); }\n}\n');
    await addFile(page, 'Member.java', 'package club.entity;\npublic class Member {\n  public final String name;\n  public Member(String name) { this.name = name; }\n}\n');
    await page.getByRole('button', { name: 'Run', exact: true }).first().click();
    const screen = page.getByRole('region', { name: 'Terminal screen' });
    await type(page, '1');
    await type(page, 'Ana');
    await expect(screen).toContainText('Ana joined');
    await type(page, '2');
    await expect(screen).toContainText('1 members at now');
    // Looking at the other tab does not end the program.
    await page.getByRole('tab', { name: 'What to try' }).click();
    await page.getByRole('tab', { name: 'Terminal' }).click();
    await expect(screen).toContainText('1 members at now');
    await type(page, '3');
    await expect(screen).toContainText('1 join, 2 count, 3 leave: 1\nName: Ana\nAna joined\n1 join, 2 count, 3 leave: 2\n1 members at now\n1 join, 2 count, 3 leave: 3\nBye', { useInnerText: true });
    await expect(page.getByRole('status').filter({ hasText: 'The program ended.' })).toBeVisible();

    // A mistake names the learner's own file and line.
    await page.getByRole('textbox', { name: 'Your program, Member.java' }).fill('package club.entity;\npublic class Member {\n  public final String name;\n  public Member(String name) { this.nam = name; }\n}\n');
    await page.getByRole('button', { name: 'Run', exact: true }).first().click();
    await expect(screen).toContainText('Member.java, line 4:', { timeout: 60_000 });
  });

  for (const [language, label] of [['python', 'Python'], ['cpp', 'C++'], ['javascript', 'JavaScript']] as const) {
    test(`${label}: the first program waits, answers and ends`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop-1280', 'One viewport is enough to prove the compiled path.');
      test.setTimeout(180_000);
      await open(page, 'lld-09', language);
      await page.getByRole('button', { name: 'Run', exact: true }).first().click();
      const screen = page.getByRole('region', { name: 'Terminal screen' });
      await type(page, 'park');
      await type(page, 'leave');
      await type(page, 'exit');
      await expect(page.getByRole('status').filter({ hasText: 'The program ended.' })).toBeVisible({ timeout: 60_000 });
      await expect(screen).toContainText('Parking Lot\nCommand: park\nNot written yet: park\nCommand: leave\nNot written yet: leave\nCommand: exit', { useInnerText: true });
    });
  }

  test('an endless loop can be stopped, and the program can be started again', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1280', 'One viewport is enough to prove it.');
    test.setTimeout(120_000);
    await open(page, 'lld-09', 'java');
    await page.getByRole('textbox', { name: 'Your program' }).fill('import java.util.*;\npublic class Main { public static void main(String[] a) { Scanner in = new Scanner(System.in); System.out.println("hello"); String s = in.next(); while (s.equals("loop")) { } System.out.println("not a loop"); } }');
    await page.getByRole('button', { name: 'Run', exact: true }).first().click();
    await type(page, 'loop');
    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    const screen = page.getByRole('region', { name: 'Terminal screen' });
    await expect(screen).toContainText('hello\nloop', { useInnerText: true });
    await page.getByRole('button', { name: 'Start again' }).click();
    await type(page, 'x');
    await expect(screen).toContainText('not a loop');
  });
});

test('LLD: the full solution shows every class in its own file and runs in a terminal', async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, 'lld-27', 'java');
  await activate(page.getByRole('tab', { name: 'Solution', exact: true }), page);
  await page.getByRole('button', { name: 'Show the solution now' }).click();
  await expect(page.getByRole('region', { name: 'Main.java, solution code' })).toContainText('public static void main(String[] args)');
  await page.getByRole('button', { name: 'NotificationService.java' }).click();
  await expect(page.getByRole('region', { name: 'NotificationService.java, solution code' })).toContainText('class NotificationService');
  const terminal = page.getByRole('region', { name: 'Solution terminal', exact: true });
  await terminal.getByRole('button', { name: 'Start' }).click();
  await type(page, 'help');
  await expect(terminal).toContainText('Commands, with an example of each:');
  await type(page, 'send nonsense');
  await expect(terminal).toContainText('Refused: ');
  await page.getByRole('group', { name: 'Type an example for me' }).getByRole('button').first().click();
  await expect(terminal.getByRole('status')).toHaveText('Waiting for you to type', { timeout: 60_000 });

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  const found = await new AxeBuilder({ page }).analyze();
  expect(found.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
});

test('LLD: what to try is a list the learner ticks, and it is kept', async ({ page }) => {
  await open(page, 'lld-01', 'java');
  const toList = async () => {
    if (isPhone(page)) await activate(page.getByRole('tab', { name: 'Code', exact: true }), page);
    await activate(page.getByRole('button', { name: 'What to try', exact: true }), page);
    await expect(page.getByRole('tab', { name: 'What to try' })).toHaveAttribute('aria-selected', 'true');
  };
  await toList();
  await expect(page.getByText(/0 of \d+ done/)).toBeVisible();
  await page.locator('.try__name').first().click();
  await expect(page.getByText(/1 of \d+ done/)).toBeVisible();
  const found = await new AxeBuilder({ page }).analyze();
  expect(found.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  await page.reload();
  await expect(page.locator('.pbar__title')).toBeVisible({ timeout: 30_000 });
  await toList();
  await expect(page.getByText(/1 of \d+ done/)).toBeVisible();
});

test('LLD: the code has the whole pane until Run, then the terminal opens under it', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page, 'lld-09', 'javascript');
  if (isPhone(page)) await activate(page.getByRole('tab', { name: 'Code', exact: true }), page);
  const editor = page.getByRole('textbox', { name: 'Your program' });
  await expect(editor).toBeVisible();
  await expect(page.locator('.ptest')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Terminal', exact: true })).toHaveCount(0);

  // The header keeps the file, the language and full screen; the small tools are under the code.
  // (On a phone or a tablet that bar has no room for them, and they stay beside the language.)
  const bar = page.locator('.ide__foot');
  const tools = (page.viewportSize()?.width ?? 1280) < 1024 ? page.locator('.ide__files') : bar;
  for (const name of ['Your own program', 'Auto-checked', 'What to try']) await expect(bar.getByRole('button', { name, exact: true })).toBeVisible();
  for (const name of ['Reset', 'Copy code', 'Format code', 'Editor notes and shortcuts']) await expect(tools.getByRole('button', { name, exact: true })).toBeVisible();
  await activate(tools.getByRole('button', { name: 'Editor notes and shortcuts' }), page);
  await expect(page.getByRole('region', { name: 'Editor notes and shortcuts' })).toBeInViewport({ ratio: 0.95 });
  await page.keyboard.press('Escape');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  const found = await new AxeBuilder({ page }).analyze();
  expect(found.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);

  // Switching keeps the keyboard on the button that was pressed.
  await activate(bar.getByRole('button', { name: 'Auto-checked' }), page);
  await expect(page.getByRole('textbox', { name: 'Your design' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Auto-checked' })).toBeFocused();
  await activate(page.getByRole('button', { name: 'Your own program' }), page);

  await activate(page.getByRole('button', { name: 'Run', exact: true }).filter({ visible: true }).first(), page);
  await type(page, 'park');
  await expect(page.getByRole('region', { name: 'Terminal screen' })).toContainText('Not written yet: park');
});
