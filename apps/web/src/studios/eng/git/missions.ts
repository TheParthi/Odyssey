import { Repo, runGit, type GitOutcome } from '@odyssey/engine-git';

/** One thing to do: why, the command that does it, and how the page knows it is done. */
export interface GitStep {
  readonly say: string;
  readonly type: string;
  readonly done: (repo: Repo, last: string) => boolean;
}
export interface Mission {
  readonly id: string;
  readonly title: string;
  readonly story: string;
  /** Run before the learner starts. */
  readonly setup: ReadonlyArray<string>;
  readonly steps: ReadonlyArray<GitStep>;
  /** What has been learned, said when every step is done. */
  readonly learned: string;
}

const step = (say: string, type: string, done: GitStep['done']): GitStep => ({ say, type, done });
const at = (r: Repo, branch: string) => r.commits.get(r.branches.get(branch) ?? '');
const saved = (r: Repo, branch: string, file: string) => at(r, branch)?.files[file];
const verb = (line: string) => line.trim().replace(/^git\s+/, '').split(/\s+/)[0] ?? '';

const CAFE = ['write menu.txt Soup 5', 'write hours.txt 9 to 5', 'git add .', 'git commit -m "First menu"'];

export const MISSIONS: ReadonlyArray<Mission> = [
  {
    id: 'save',
    title: 'Save your work',
    story: 'Ana has a café. Her menu is a file. She wants to save it in a way that she can always go back to.',
    setup: [],
    steps: [
      step('Make the file. “write” is our stand-in for a text editor: it puts “Soup 5” in menu.txt.', 'write menu.txt Soup 5', (r) => r.work['menu.txt'] !== undefined),
      step('Choose what will be saved. “git add” puts a copy of the file in the middle box. Nothing is saved yet.', 'git add menu.txt', (r) => r.index.has('menu.txt') || r.commits.size > 0),
      step('Save it. “git commit” keeps everything in the middle box for good, with a short note that says what it is.', 'git commit -m "First menu"', (r) => r.commits.size > 0),
      step('Look at the list of saves. There is one so far.', 'git log', (_, last) => verb(last) === 'log'),
    ],
    learned: 'You change a file, choose it with add, and save it with commit. A save is called a commit, and it is never overwritten.',
  },
  {
    id: 'choose',
    title: 'Save one change, not the other',
    story: 'Ana changes the price of the soup, and starts to change the opening hours. The hours are not finished. Only the price should be saved.',
    setup: CAFE,
    steps: [
      step('Change the price.', 'write menu.txt Soup 6', (r) => r.work['menu.txt'] !== 'Soup 5'),
      step('Start to change the hours.', 'write hours.txt 9 to ?', (r) => r.work['hours.txt'] !== '9 to 5'),
      step('Ask Git what has changed. It names both files.', 'git status', (_, last) => verb(last) === 'status'),
      step('Choose only the menu.', 'git add menu.txt', (r) => r.index.has('menu.txt') || r.commits.size > 1),
      step('Save. Look at the boxes: the hours stay in your folder, and only the price is saved.', 'git commit -m "Soup costs 6"', (r) => r.commits.size > 1),
    ],
    learned: 'This is why there is a middle box. You decide what belongs together in one save, and unfinished work stays out of it.',
  },
  {
    id: 'branch',
    title: 'Try an idea safely',
    story: 'Ana wonders about a summer menu. She wants to try it without touching the real one.',
    setup: CAFE,
    steps: [
      step('Make a branch called summer and go there. A branch is a second line of saves that starts here.', 'git switch -c summer', (r) => r.branches.has('summer') && r.head === 'summer'),
      step('Change the menu. You are on summer now, so main is not touched.', 'write menu.txt Cold soup 5', (r) => (r.work['menu.txt'] ?? '') !== 'Soup 5'),
      step('Choose the change.', 'git add menu.txt', (r) => r.index.has('menu.txt') || saved(r, 'summer', 'menu.txt') !== 'Soup 5'),
      step('Save it. Only the summer flag moves to the new save.', 'git commit -m "Summer menu"', (r) => saved(r, 'summer', 'menu.txt') !== 'Soup 5'),
      step('Go back to main and watch menu.txt in your folder: it says Soup 5 again.', 'git switch main', (r) => r.head === 'main' && saved(r, 'summer', 'menu.txt') !== 'Soup 5'),
    ],
    learned: 'On a branch you can try anything. The main line stays as it was, and you can change between the two at any time.',
  },
  {
    id: 'merge',
    title: 'Keep the idea',
    story: 'The guests love the summer menu. Ana wants it on the main line.',
    setup: [...CAFE, 'git switch -c summer', 'write menu.txt Cold soup 5', 'git add .', 'git commit -m "Summer menu"', 'git switch main'],
    steps: [
      step('You are on main. Bring the saves of summer in. Watch the main flag.', 'git merge summer', (r) => saved(r, 'main', 'menu.txt') !== 'Soup 5'),
      step('Look at the list. Main now has both saves.', 'git log', (_, last) => verb(last) === 'log'),
    ],
    learned: 'Bringing one branch into another is called a merge. Main had no new saves of its own, so Git only moved its flag forward. Nothing had to be mixed.',
  },
  {
    id: 'both',
    title: 'Two people, two changes',
    story: 'Ana raised the price on main. At the same time Ben changed the hours on his own branch. Both changes should be kept.',
    setup: [...CAFE, 'git switch -c ben', 'write hours.txt 8 to 6', 'git add .', 'git commit -m "Open longer"', 'git switch main', 'write menu.txt Soup 6', 'git add .', 'git commit -m "Soup costs 6"'],
    steps: [
      step('The two lines have grown apart. Look at the picture, then bring in Ben’s work.', 'git merge ben', (r) => (at(r, 'main')?.parents.length ?? 0) > 1),
      step('Read the hours. Ben’s change is here, and Ana’s price too.', 'cat hours.txt', (_, last) => verb(last) === 'cat'),
    ],
    learned: 'Both sides had new saves, so Git made one more save that joins them. They had changed different files, so Git could do it alone.',
  },
  {
    id: 'conflict',
    title: 'Both changed the same thing',
    story: 'Ana made the soup 6. Ben made it 4. Git cannot know who is right, so it asks you.',
    setup: [...CAFE, 'git switch -c ben', 'write menu.txt Soup 4', 'git add .', 'git commit -m "Soup costs 4"', 'git switch main', 'write menu.txt Soup 6', 'git add .', 'git commit -m "Soup costs 6"'],
    steps: [
      step('Bring in Ben’s work. This time Git stops and says CONFLICT. Nothing is broken: it is a question.', 'git merge ben', (r) => r.conflicts.length > 0),
      step('Open the file. Git has written both versions in it, with marks between them.', 'cat menu.txt', (r, last) => verb(last) === 'cat' || r.conflicts.length === 0),
      step('Ana and Ben talk and agree on 5. Write what the file should say, without the marks.', 'write menu.txt Soup 5', (r) => !(r.work['menu.txt'] ?? '').includes('<<<<')),
      step('Add it. That tells Git the question is answered.', 'git add menu.txt', (r) => r.conflicts.length === 0),
      step('Save the answer. The two lines are joined.', 'git commit -m "We agree on 5"', (r) => (at(r, 'main')?.parents.length ?? 0) > 1),
    ],
    learned: 'A conflict only means that two people changed the same thing. Choose what the file should say, add it, and commit.',
  },
  {
    id: 'free',
    title: 'Play freely',
    story: 'An empty folder and no tasks. Try any command and watch what it does.',
    setup: [],
    steps: [],
    learned: '',
  },
];

export interface Played {
  readonly repo: Repo;
  readonly said: ReadonlyArray<GitOutcome>;
  /** The line of the picture each commit was made on. */
  readonly lane: ReadonlyMap<string, number>;
  /** How many steps of the mission are done. */
  readonly step: number;
}

/** Runs a mission's setup and the learner's commands from the start, so that taking one back is just running the rest again. */
export function play(mission: Mission, commands: ReadonlyArray<string>): Played {
  const repo = new Repo();
  const lane = new Map<string, number>();
  const lanes = new Map<string, number>([['main', 0]]);
  const run = (line: string): GitOutcome | undefined => {
    const out = runGit(line, repo).outcomes[0];
    for (const id of repo.commits.keys()) {
      if (lane.has(id)) continue;
      if (!lanes.has(repo.head)) lanes.set(repo.head, lanes.size);
      lane.set(id, lanes.get(repo.head)!);
    }
    return out;
  };
  for (const c of mission.setup) run(c);
  const said: GitOutcome[] = [];
  let at = 0;
  for (const c of commands) {
    const out = run(c);
    if (out === undefined) continue;
    said.push(out);
    while (out.ok && at < mission.steps.length && mission.steps[at]!.done(repo, c)) at++;
  }
  return { repo, said, lane, step: at };
}
