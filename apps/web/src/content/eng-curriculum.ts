import type { Curriculum, Exercise, Lesson, Tagged, Unit } from '@odyssey/contracts';
import { curated } from '@odyssey/provenance';

/**
 * The Git and Tools curriculum — **M09 tranches 1 and 2 only**.
 *
 * `phase0.5/02-module-architecture.md` and `05-engineering-practice.md` divide M09 into three
 * tranches, and this studio implements the first two:
 *
 *   · **Tranche 1** — Git (including real conflicts), testing, debugging.
 *   · **Tranche 2** — HTTP and APIs, authentication, secure coding.
 *   · **Tranche 3** — build, containers, CI/CD, operations, incidents. **Research-required, and
 *     deliberately absent.** Nothing here promotes it into scope, because tranche 3 is the part
 *     that needs infrastructure Odyssey does not have and ages fastest.
 *
 * The Git lessons run against a real object model — commits, branches, a three-way merge with a
 * genuine merge base — so a conflict in a lesson is produced by the merge algorithm. The studio
 * says plainly that this is Git's *model* and not Git.
 */

const AUTHOR = curated(null, 'docs/content/eng', null) as Extract<
  Tagged<null>,
  { provenance: 'curated' }
>;

const MEASURED = 'measured from the Odyssey git model and pinned by eng-answer-keys.test.ts';

export type EngExercise = Exercise;
type EngLesson = Lesson<EngExercise>;

/** A lesson whose workspace is the command console gets a script to start from. */
export const LESSON_SCRIPT: Readonly<Record<string, string>> = {
  'eng-01-commits': ['write notes.txt first draft', 'status', 'add notes.txt', 'status'].join('\n'),
  'eng-02-branches': [
    'write app.txt v1',
    'add .',
    'commit "first version"',
    'branch feature',
    'checkout feature',
    'write app.txt v1 plus a feature',
    'add .',
    'commit "add the feature"',
    'checkout main',
    'merge feature',
    'log',
  ].join('\n'),
  'eng-03-conflicts': [
    'write config.txt timeout = 30',
    'add .',
    'commit "add config"',
    'branch tuning',
    'checkout tuning',
    'write config.txt timeout = 60',
    'add .',
    'commit "raise the timeout"',
    'checkout main',
    'write config.txt timeout = 10',
    'add .',
    'commit "lower the timeout"',
    'merge tuning',
    'cat config.txt',
  ].join('\n'),
};

/* ------------------------------------------------------------------ Unit 1 */

const commits: EngLesson = {
  id: 'eng-01-commits',
  title: 'What a commit actually is',
  objective:
    'Explain the difference between the working tree, the index and a commit, and say why the index exists.',
  provenance: AUTHOR,
  blocks: [
    {
      kind: 'prose',
      body:
        'Git keeps your work in three places at once, and almost every confusing moment with it comes from not knowing which one you are looking at.',
    },
    {
      kind: 'prose',
      body:
        'The **working tree** is the files as they are right now. The **index** — also called the staging area — is the set of changes you have said belong in the next commit. A **commit** is a permanent snapshot of everything, with a parent, a message and an identifier.',
    },
    {
      kind: 'example',
      body:
        'Run the script. `status` after writing the file shows it under *Changes not staged for commit*; after `add notes.txt` the same file appears under *Changes to be committed*. Nothing about the file changed — only which of the three places Git is counting it in.',
    },
    {
      kind: 'prose',
      body:
        'This is why `commit` with nothing staged is an error rather than a no-op. Git commits the **index**, not the working tree, so "I saved the file and committed and my change is missing" is nearly always a missing `add`.',
    },
    {
      kind: 'caution',
      body:
        'This console implements Git’s **model**, not Git. There are no remotes, no packfiles, no rename detection, and the identifiers are a short content digest rather than SHA-1. Everything you see here is really computed — the commits exist, the branches point at them, the merges are three-way — but do not leave believing you have used the real thing.',
    },
  ],
  exercises: [
    {
      kind: 'choice',
      id: 'eng-01-x1',
      prompt:
        'You edit a file, run `add` on it, then edit it again and commit. What is in the commit?',
      options: [
        { id: 'a', label: 'The version as it was when you ran `add`' },
        { id: 'b', label: 'The version as it is now, since commit takes the latest' },
        { id: 'c', label: 'Both versions, as two commits' },
        { id: 'd', label: 'Nothing, because the file changed after staging' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'That is what most people expect, and it is the reason the index trips them up. `commit` records the index, and the index holds what `add` put there.',
        c: 'One commit is made per `commit`. The second edit is simply not in it.',
        d: 'The commit succeeds. The surprise is what is *in* it.',
      },
      hints: [
        'Which of the three places does `commit` read from?',
        '`add` copies the file into the index at the moment you run it.',
      ],
      explanation:
        'The staged version. This is the single most useful thing to know about the index: `add` is a snapshot, not a label. Run `status` after the second edit and the file appears in **both** lists at once — staged and unstaged — which is Git telling you exactly this.',
    },
    {
      kind: 'explain',
      id: 'eng-01-x2',
      prompt: 'Why does Git have an index at all? What would be lost without it?',
      modelAnswer:
        'It lets you choose what goes into a commit, rather than committing everything you happen to have changed. In practice you are often part-way through two things at once — a fix and some debugging prints — and the index is what lets the fix be committed on its own. Without it every commit would be "everything in my working tree at this second", so commits would stop being coherent units of work and the history would stop being useful for review or for finding when something broke.',
      keyPoints: [
        'It separates "what I have changed" from "what I am committing"',
        'It lets one commit be one coherent change',
        'Without it, history stops being reviewable',
        'It is why `commit` with nothing staged is an error',
      ],
      hints: ['What are you usually doing when more than one change is in your working tree?'],
      explanation:
        'Compare with the model answer and mark your own. The index is the most-complained-about part of Git and the one that most repays understanding.',
    },
  ],
};

const branches: EngLesson = {
  id: 'eng-02-branches',
  title: 'Branches, and why a merge sometimes makes no commit',
  objective:
    'Create a branch, merge it, and explain when Git fast-forwards instead of making a merge commit.',
  provenance: AUTHOR,
  blocks: [
    {
      kind: 'prose',
      body:
        'A branch is not a copy of your code. It is a **name pointing at one commit**, and committing moves the name forward. That is the whole of it, and it is why branching is instant however large the project.',
    },
    {
      kind: 'example',
      body:
        'Run the script. It commits on `main`, branches to `feature`, commits there, switches back and merges. The merge reports **Fast-forward** and says no merge commit was needed — because `main` had not moved since the split, so bringing in `feature` is just moving the pointer.',
    },
    {
      kind: 'prose',
      body:
        'If both branches *had* moved, there would be two lines of history to reconcile, and Git would make a **merge commit** with two parents to record the join. The `log` then shows that commit marked as a merge.',
    },
    {
      kind: 'caution',
      body:
        'Switching branches with uncommitted changes is refused here, as it often is in Git, because the switch would overwrite work that is in no commit. The error names the next action: commit the changes or undo them. An error you can act on is worth more than a clever rescue you did not ask for.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'eng-02-x1',
      prompt:
        'After the script runs, how many commits does `log` list on `main`?',
      unit: 'commits',
      expected: curated(2, MEASURED),
      tolerance: 0,
      hints: [
        'Count the `commit` commands in the script.',
        'Does a fast-forward add a commit of its own?',
      ],
      explanation:
        'Two — the first version and the feature. A fast-forward adds **no** commit: it moves the branch pointer to a commit that already existed. That is why the history of a fast-forwarded merge looks as though the branch never happened.',
    },
    {
      kind: 'choice',
      id: 'eng-02-x2',
      prompt: 'When does Git make a merge commit rather than fast-forwarding?',
      options: [
        { id: 'a', label: 'When both branches have commits the other does not' },
        { id: 'b', label: 'Whenever you run merge' },
        { id: 'c', label: 'When the two branches changed the same file' },
        { id: 'd', label: 'When the branch has more than one commit' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'Not when the other branch is simply ahead. Then there is nothing to reconcile and the pointer moves.',
        c: 'That is when you get a *conflict*, which is the next lesson. A merge commit is about the shape of the history, not about which files were touched.',
        d: 'The number of commits on the branch does not matter — only whether this branch has moved too.',
      },
      hints: ['What is there to record if only one side moved?'],
      explanation:
        'A merge commit exists to record that two lines of history joined. If only one side moved there is only one line, so nothing needs recording and the pointer simply advances.',
    },
  ],
};

const conflicts: EngLesson = {
  id: 'eng-03-conflicts',
  title: 'A real conflict, and how to end one',
  objective:
    'Produce a merge conflict, read what Git wrote into the file, and finish the merge honestly.',
  provenance: AUTHOR,
  blocks: [
    {
      kind: 'prose',
      body:
        'A conflict is not an error and not a failure. It is Git declining to guess. Both branches changed the same thing since they split, and the only person who knows which change should survive is you.',
    },
    {
      kind: 'prose',
      body:
        'The script sets `timeout = 30`, then one branch raises it to 60 while the other lowers it to 10. Merging reports **CONFLICT: 1 file(s) could not be merged automatically** and leaves the file holding both versions between markers.',
    },
    {
      kind: 'example',
      body:
        '`cat config.txt` shows exactly what was written: `<<<<<<< main`, then `timeout = 10`, then `=======`, then `timeout = 60`, then `>>>>>>> tuning`. Above the separator is **your** branch; below it is the branch you are merging in.',
    },
    {
      kind: 'prose',
      body:
        'The third version matters and is invisible in the file: the **merge base**, `timeout = 30`, the last commit both branches shared. It is how Git knew this was a disagreement rather than one side simply being newer — and it is why a file only one branch touched merges silently.',
    },
    {
      kind: 'caution',
      body:
        'Committing with the markers still in the file is the classic disaster: it compiles in some languages, passes a careless review, and ships `<<<<<<< main` to production. This console refuses it twice over — `resolve` rejects content containing markers, and `commit` refuses while any conflict is unresolved.',
    },
    {
      kind: 'prose',
      body:
        'To finish: decide what the file should actually say, `resolve config.txt <content>`, then `commit`. Resolving is a decision, not a merge technique — and "take theirs" is a decision too, as long as it is one you made.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'eng-03-x1',
      prompt: 'How many files does the script’s merge report as conflicted?',
      unit: 'files',
      expected: curated(1, MEASURED),
      tolerance: 0,
      hints: ['Only files changed on *both* sides since the split can conflict.'],
      explanation:
        'One. Only `config.txt` was changed on both branches. A file touched by one side merges without comment, which is the merge base doing its work.',
    },
    {
      kind: 'choice',
      id: 'eng-03-x2',
      prompt: 'What is the content between `=======` and `>>>>>>>`?',
      options: [
        { id: 'a', label: 'The version from the branch being merged in' },
        { id: 'b', label: 'The version from the branch you are on' },
        { id: 'c', label: 'The common ancestor both branches started from' },
        { id: 'd', label: "Git's suggested resolution" },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'That is above the `=======`, under the `<<<<<<<` line, which names your current branch.',
        c: 'The merge base is not written into the file at all by default — which is a large part of why conflicts are confusing. It is shown separately in this studio.',
        d: 'Git suggests nothing. Declining to choose is the entire point of a conflict.',
      },
      hints: ['The `<<<<<<<` and `>>>>>>>` lines are labelled with branch names. Read them.'],
      explanation:
        'Theirs — the branch you named in the merge command. Yours is above the separator. The labels on the marker lines tell you which is which, and they are worth reading rather than guessing.',
    },
    {
      kind: 'explain',
      id: 'eng-03-x3',
      prompt:
        'Your colleague resolves every conflict by taking their own version, every time. What is the risk, and what would you suggest instead?',
      modelAnswer:
        'They are silently discarding other people’s work. A conflict means two people changed the same thing, and "mine wins" throws away a change that someone made deliberately and that may be the one the tests depend on — with no record that it happened, because the merge commit looks ordinary. What to do instead is read both sides and the merge base, work out what each change was *for*, and produce the version that does both jobs — or, if they genuinely conflict, talk to the person. Resolving a conflict is a decision about the product, not a mechanical step.',
      keyPoints: [
        'Taking one side always discards real work',
        'The merge commit records no trace of what was dropped',
        'Read both sides and the base to understand the intent',
        'Where intents genuinely clash, that is a conversation, not an edit',
      ],
      hints: ['What happened to the change that was not chosen?'],
      explanation:
        'Compare with the model answer and mark your own. This is the single most expensive habit in day-to-day version control, and it leaves no evidence behind.',
    },
  ],
};

const versionControl: Unit<EngExercise> = {
  id: 'eng-u1',
  title: 'Version control',
  summary: 'The three places your work lives, branches as pointers, and a conflict that is real.',
  lessons: [commits, branches, conflicts],
};

/* ------------------------------------------------------------------ Unit 2 */

const debugging: EngLesson = {
  id: 'eng-04-debugging',
  title: 'Debugging from evidence',
  objective:
    'Work from a stack trace and a reproduction to a cause, instead of changing things to see what happens.',
  provenance: AUTHOR,
  blocks: [
    {
      kind: 'prose',
      body:
        'Debugging is not a talent. It is a procedure: **reproduce it, narrow it, explain it, fix it, prove it**. Skipping any of the five is how an afternoon disappears.',
    },
    {
      kind: 'prose',
      body:
        '**Reproduce** first, reliably. A bug you cannot cause on demand cannot be confirmed fixed — you can only notice it has stopped happening, which is not the same thing and is often temporary.',
    },
    {
      kind: 'prose',
      body:
        '**Narrow** by halving. Does it happen with a smaller input? Without that argument? On the line before? Each answer removes half the possibilities, which is why this converges so much faster than reading the code from the top.',
    },
    {
      kind: 'prose',
      body:
        '**Explain** before fixing. If you cannot say *why* the bug produces exactly the behaviour you saw, you do not yet have the cause — you have a suspect. A fix applied to a suspect usually moves the symptom somewhere else.',
    },
    {
      kind: 'example',
      body:
        'The Programming Studio’s debugger is this procedure made visible: the stack says which calls were in progress, the variables say what the values were, and stepping backwards narrows without re-running. Lesson 7 there uses exactly this stack.',
    },
    {
      kind: 'caution',
      body:
        'The commonest failure is fixing the symptom. A crash on an empty list can be silenced with an `if`, and if the real question is *why is the list empty*, the `if` hides the bug and ships it. Ask what the empty list means before deciding it is allowed.',
    },
  ],
  exercises: [
    {
      kind: 'choice',
      id: 'eng-04-x1',
      prompt:
        'A bug happens "sometimes" in production and never locally. What is the first thing to do?',
      options: [
        { id: 'a', label: 'Find what differs between the two, and reproduce it' },
        { id: 'b', label: 'Add logging everywhere and wait for it to happen again' },
        { id: 'c', label: 'Fix the most likely cause and watch whether it recurs' },
        { id: 'd', label: 'Rewrite the part of the code it seems to come from' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'Logging is useful once you know roughly where to look. Scattered everywhere it produces volume rather than evidence, and you still have no reproduction.',
        c: 'Then you cannot tell a fix from a coincidence. Intermittent bugs "stop happening" on their own constantly, and you will believe you fixed it.',
        d: 'Rewriting without a cause usually produces working code with the same bug, now in a less familiar place.',
      },
      hints: ['What does "never locally" tell you?'],
      explanation:
        'The difference between the environments *is* the bug, almost always — data volume, concurrency, timezone, configuration, a slower disk. Making it happen on demand is the whole job; the fix is usually easy afterwards.',
    },
    {
      kind: 'explain',
      id: 'eng-04-x2',
      prompt:
        'A stack trace says the error is in a library function you did not write. Where is the bug likely to be, and why?',
      modelAnswer:
        'Almost certainly in my own code, at the point that called the library — the trace shows where the program *stopped*, not where the mistake was made. Widely used libraries are exercised by thousands of people, so the probability that I have found a new bug in one is low compared with the probability that I passed it something it documented as invalid. I would read down the stack to the first frame that is mine, look at the arguments being passed there, and work out where that value came from.',
      keyPoints: [
        'A trace shows where it stopped, not where the mistake was',
        'Read down to the first frame you own',
        'Library code is far better exercised than yours',
        'The bad value usually originates further up still',
      ],
      hints: ['What does a stack trace actually record?'],
      explanation:
        'Compare with the model answer and mark your own. "Read down to the first frame that is mine" is the single most useful habit when a trace is long.',
    },
  ],
};

const testingPractice: EngLesson = {
  id: 'eng-05-testing',
  title: 'Tests that could fail',
  objective:
    'Say what a test is evidence of, and recognise the ones that pass whatever the code does.',
  provenance: AUTHOR,
  blocks: [
    {
      kind: 'prose',
      body:
        'A test is an experiment with a predicted result. Its value is entirely in whether it **could have failed** — a test that passes no matter what the code does is worse than no test, because it reports confidence it has not earned.',
    },
    {
      kind: 'prose',
      body:
        'The quickest check on a new test is to **break the code on purpose** and watch the test fail. If it does not, it is not testing what you think. Odyssey applies this rule to itself: the answer-key tests behind every studio run a deliberately wrong solution and require it to fail.',
    },
    {
      kind: 'prose',
      body:
        'Choose cases where behaviour **changes**: zero, one, empty, the boundary, the value just past it, and the invalid input. Cases from the middle of a range mostly duplicate each other.',
    },
    {
      kind: 'caution',
      body:
        'Passing tests are evidence about the cases you thought of, and nothing more. This applies to this product too: a green suite across every studio means the numbers are reproducible, and says nothing about whether the teaching is any good — which is why human review is a separate, mandatory gate here.',
    },
  ],
  exercises: [
    {
      kind: 'choice',
      id: 'eng-05-x1',
      prompt:
        'A test asserts that a function "returns something". Which is the fairest description?',
      options: [
        { id: 'a', label: 'It can only fail if the function crashes or returns nothing' },
        { id: 'b', label: 'It confirms the function works' },
        { id: 'c', label: 'It is a reasonable smoke test and nothing more' },
        { id: 'd', label: 'It is better than no test' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'It cannot. Returning the wrong answer passes it, which is the most likely way for the function to be broken.',
        c: 'That is a kind defence, and it is how such tests survive review. Being honest about what it covers matters more than the label.',
        d: 'Arguably worse: it contributes to a passing suite and a coverage figure while checking almost nothing, so it makes the suite less trustworthy than if it were absent.',
      },
      hints: ['List the ways the function could be wrong. How many does the test catch?'],
      explanation:
        'Its failure conditions are the whole of its value, and here they are "crashed" or "returned nothing". Everything else — wrong number, wrong sign, wrong type — passes.',
    },
    {
      kind: 'explain',
      id: 'eng-05-x3',
      prompt:
        'Your team has 95% test coverage and ships bugs constantly. What does that tell you?',
      modelAnswer:
        'That coverage measures which lines ran during the tests, not whether anything was checked about them. A suite can execute almost every line and assert almost nothing, or assert only that nothing threw. It also says nothing about which cases were chosen: the bugs are at boundaries and on invalid input, and a suite built from happy-path cases can be near-total coverage and miss all of them. I would stop looking at the percentage and look at what the failing bugs had in common, then write cases that would have caught those.',
      keyPoints: [
        'Coverage measures execution, not assertion',
        'Happy-path cases can cover almost everything and catch almost nothing',
        'Bugs cluster at boundaries and invalid input',
        'Work backwards from bugs that escaped',
      ],
      hints: ['What exactly does a coverage tool measure?'],
      explanation:
        'Compare with the model answer and mark your own. Coverage is a useful way to find code with *no* tests, and a poor way to judge the tests that exist.',
    },
  ],
};

const craft: Unit<EngExercise> = {
  id: 'eng-u2',
  title: 'Debugging and testing',
  summary: 'A procedure for finding causes, and tests that are evidence rather than decoration.',
  lessons: [debugging, testingPractice],
};

/* ------------------------------------------------------------------ Unit 3 */

const http: EngLesson = {
  id: 'eng-06-http',
  title: 'HTTP, and what a status code is for',
  objective:
    'Read a request and response, and choose a status code that tells the caller what to do.',
  provenance: AUTHOR,
  blocks: [
    {
      kind: 'prose',
      body:
        'An HTTP exchange is a request — a method, a path, headers, sometimes a body — and a response, which is a status code, headers and usually a body. Everything on the web is this, repeated.',
    },
    {
      kind: 'prose',
      body:
        'The **method** says what kind of operation it is. `GET` reads and must change nothing. `POST` creates. `PUT` replaces. `DELETE` removes. A `GET` that changes data is the classic sin: caches and link previews will call it, and they are entitled to.',
    },
    {
      kind: 'prose',
      body:
        'The **status code** is for the caller, not for the log. `200` succeeded. `201` created something. `400` means the request itself was wrong. `401` means *you are not authenticated*; `403` means *you are, and still may not*. `404` not found. `409` conflict. `500` means the server broke, and is never the client’s fault.',
    },
    {
      kind: 'caution',
      body:
        'Returning `200` with `{"error": "not found"}` inside it is the most common API mistake there is. Every cache, proxy, retry policy and monitoring dashboard between you and the caller reads the status code and not your body, so they all believe it worked.',
    },
  ],
  exercises: [
    {
      kind: 'choice',
      id: 'eng-06-x1',
      prompt:
        'A signed-in user requests another user’s private document. Which status code?',
      options: [
        { id: 'a', label: '403, because they are authenticated but not allowed' },
        { id: 'b', label: '401, because they are not allowed' },
        { id: 'c', label: '404, to avoid revealing that the document exists' },
        { id: 'd', label: '400, because the request is wrong' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: '401 means *not authenticated* — it invites the caller to log in, which they already have. Sending it makes a well-behaved client log out a user who is fine.',
        c: 'A defensible choice in some products, and a real technique: it stops an attacker confirming that a document exists. But it is a deliberate trade against clarity, not the default answer, and it should be a decision the team wrote down.',
        d: '400 means malformed. This request is perfectly well formed; the problem is permission.',
      },
      hints: ['What is the difference between "who are you" and "you may not"?'],
      explanation:
        '403. The distinction matters because clients act on it: 401 should trigger a login, 403 should not. Option (c) is worth knowing as a deliberate information-hiding choice — the point is that it is a choice.',
    },
    {
      kind: 'explain',
      id: 'eng-06-x2',
      prompt: 'Why must a `GET` request not change anything?',
      modelAnswer:
        'Because everything between the client and the server assumes it does not. Browsers prefetch links, caches replay them, crawlers follow them, proxies retry them on a timeout, and users refresh. If a GET deletes a record, any of those can delete records nobody asked to delete — and the classic version of this is a crawler following every "delete" link on an admin page and emptying the database. Changes belong on POST, PUT or DELETE, which none of that machinery will call on its own.',
      keyPoints: [
        'Caches, prefetchers, crawlers and retries all assume GET is safe',
        'A retry on timeout would repeat the change',
        'The crawler-deletes-everything story is real and common',
        'Use POST, PUT or DELETE for anything that changes state',
      ],
      hints: ['Who else calls your URLs besides your own code?'],
      explanation:
        'Compare with the model answer and mark your own. "Safe" is the formal word for this property, and it is a contract with the whole web rather than a style preference.',
    },
  ],
};

const security: EngLesson = {
  id: 'eng-07-secure',
  title: 'Authentication, authorisation and the inputs you did not expect',
  objective:
    'Tell authentication from authorisation, and say why input must be treated as data rather than code.',
  provenance: AUTHOR,
  blocks: [
    {
      kind: 'prose',
      body:
        '**Authentication** is *who are you*. **Authorisation** is *what may you do*. They are different systems, they fail differently, and confusing them produces the most common serious bug in web software: a logged-in user reaching somebody else’s data by changing a number in a URL.',
    },
    {
      kind: 'prose',
      body:
        'That bug has a name — **insecure direct object reference** — and one rule prevents it: every request that names a resource must check that *this* user may have *that* resource. Checking at login that they are a real user says nothing about this document.',
    },
    {
      kind: 'prose',
      body:
        'The second rule is that **input is data, never code**. SQL injection, cross-site scripting and command injection are one mistake in three costumes: text from outside was pasted into something that gets interpreted. The fix is never cleverer escaping — it is a mechanism that keeps data and code apart, such as parameterised queries, which the SQL Studio uses for every query it runs.',
    },
    {
      kind: 'caution',
      body:
        'Hiding something is not securing it. A disabled button, an unlinked admin page and an id nobody would guess are all defeated by anybody who opens the network tab. Every check that matters must happen where the learner cannot reach it — which, for a local-first product like this one, is an honest limitation worth stating rather than a solved problem.',
    },
    {
      kind: 'prose',
      body:
        'Code you write in Odyssey runs entirely in your browser: it is never sent to a server to be run, which removes a whole class of these risks. Keeping your work is a separate question, and each answer has its own risk. Work kept only in the browser is gone when the browser clears it. Work also kept on a server survives that, but the server must then check, on every request, whose work is being asked for. That is why the product offers an export and tells you where your work is saved.',
    },
  ],
  exercises: [
    {
      kind: 'choice',
      id: 'eng-07-x1',
      prompt:
        'An endpoint checks that the request has a valid session, then returns the invoice whose id is in the URL. What is wrong?',
      options: [
        { id: 'a', label: 'It never checks that this invoice belongs to this user' },
        { id: 'b', label: 'Nothing — a valid session is the check' },
        { id: 'c', label: 'Invoice ids should be random so they cannot be guessed' },
        { id: 'd', label: 'It should use POST instead of GET' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'A valid session proves who they are and nothing about what they may see. Every logged-in user can now read every invoice by changing the number.',
        c: 'Unguessable ids make it harder to find other people’s invoices and do not stop anyone who has one. That is obscurity, not authorisation — useful as a second layer, never as the only one.',
        d: 'Reading an invoice is exactly what GET is for. The method is right; the missing check is the problem.',
      },
      hints: [
        'Authentication answers one question. Which question is left unanswered?',
        'What happens if a logged-in user types a different invoice number?',
      ],
      explanation:
        'Authentication was checked and authorisation was not. The fix is one condition — *does this invoice belong to this user* — applied on every request that names a resource, not once at login.',
    },
    {
      kind: 'explain',
      id: 'eng-07-x2',
      prompt:
        'Why is "escape the dangerous characters" a weaker answer to injection than parameterised queries?',
      modelAnswer:
        'Escaping means keeping a correct list of what is dangerous, in the right encoding, in every place text is interpolated, forever — and being wrong once is enough. It is a rule applied by people, so it fails the way rules applied by people fail. A parameterised query does not interpolate at all: the query and the values travel separately, and the database never parses the value as part of the statement, so there is nothing to escape. The general principle is to pick a mechanism that makes the mistake impossible rather than a discipline that makes it unlikely.',
      keyPoints: [
        'Escaping must be correct everywhere, every time, forever',
        'Encodings and contexts differ, and the rules differ with them',
        'Parameterisation separates code from data structurally',
        'Prefer mechanisms that make the mistake impossible',
      ],
      hints: ['How many places would have to be right for escaping to work?'],
      explanation:
        'Compare with the model answer and mark your own. "Make the mistake unrepresentable" is the same reasoning behind Odyssey’s own provenance types, where rendering an untagged number is a compile error rather than a code-review note.',
    },
  ],
};

const web: Unit<EngExercise> = {
  id: 'eng-u3',
  title: 'APIs and security',
  summary: 'HTTP as a contract, the difference between who you are and what you may do, and input as data.',
  lessons: [http, security],
};

export const ENG_CURRICULUM: Curriculum<EngExercise> = {
  studioId: 'engineering',
  title: 'Git and Tools',
  units: [versionControl, craft, web],
};

export const ENG_CONTENT_VERSION = 'eng-v0.1.0';

/**
 * What M09 says exists and this studio does not implement.
 *
 * Shown in the studio, not only here. A learner who finishes seven lessons should know what is
 * missing rather than conclude they have covered engineering practice.
 */
export const NOT_IMPLEMENTED: ReadonlyArray<readonly [string, string]> = [
  ['Build and dependency management', 'Tranche 3 — research-required'],
  ['Containers', 'Tranche 3 — research-required'],
  ['CI/CD', 'Tranche 3 — research-required'],
  ['Deployment and operations', 'Tranche 3 — research-required'],
  ['Incident response', 'Tranche 3 — research-required'],
];
