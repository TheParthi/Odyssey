import { lldCredit, t, type LldProblem } from '../types.js';

export type QaOp =
  | { readonly op: 'user'; readonly id: string }
  | { readonly op: 'ask'; readonly id: string; readonly user: string; readonly title: string; readonly tags: ReadonlyArray<string> }
  | { readonly op: 'answer'; readonly id: string; readonly question: string; readonly user: string }
  | { readonly op: 'vote'; readonly user: string; readonly post: string; readonly dir: 1 | -1 | 0 }
  | { readonly op: 'accept'; readonly question: string; readonly answer: string; readonly user: string }
  | { readonly op: 'search'; readonly tag: string }
  | { readonly op: 'rep'; readonly user: string };

class User {
  rep = 1;
  constructor(readonly id: string) {}
  /** Reputation never drops below 1. */
  adjust(delta: number): void {
    this.rep = Math.max(1, this.rep + delta);
  }
}

/** Questions and answers share authorship and voting; they differ in what an upvote is worth. */
abstract class Post {
  readonly votes = new Map<string, 1 | -1>();
  constructor(readonly id: string, readonly author: User) {}
  score(): number {
    let s = 0;
    for (const v of this.votes.values()) s += v;
    return s;
  }
  abstract upvoteWorth(): number;
}

class Question extends Post {
  readonly answers: Answer[] = [];
  accepted: Answer | null = null;
  constructor(id: string, author: User, readonly title: string, readonly tags: ReadonlyArray<string>) {
    super(id, author);
  }
  upvoteWorth(): number {
    return 5;
  }
}

class Answer extends Post {
  constructor(id: string, author: User, readonly questionId: string) {
    super(id, author);
  }
  upvoteWorth(): number {
    return 10;
  }
}

/** Reputation rules, kept apart so the community can retune them. */
interface ReputationRules {
  forVote(post: Post, dir: 1 | -1 | 0): number;
  readonly accepted: number;
  readonly downvoteNeeds: number;
}

class StandardRules implements ReputationRules {
  readonly accepted = 15;
  readonly downvoteNeeds = 15;
  forVote(post: Post, dir: 1 | -1 | 0): number {
    return dir === 1 ? post.upvoteWorth() : dir === -1 ? -2 : 0;
  }
}

class Forum {
  private readonly users = new Map<string, User>();
  private readonly posts = new Map<string, Post>();
  private readonly questions: Question[] = [];
  constructor(private readonly rules: ReputationRules) {}

  join(id: string): string {
    if (this.users.has(id)) throw new Error(`Duplicate user ${id}`);
    this.users.set(id, new User(id));
    return `${id} joined (1 rep)`;
  }

  ask(id: string, userId: string, title: string, tags: ReadonlyArray<string>): string {
    if (tags.length === 0) throw new Error('A question needs at least one tag');
    const q = new Question(id, this.user(userId), title, tags);
    this.add(q);
    this.questions.push(q);
    return `${id} by ${userId}: ${title} [${tags.join(', ')}]`;
  }

  answer(id: string, questionId: string, userId: string): string {
    const q = this.question(questionId);
    const a = new Answer(id, this.user(userId), questionId);
    this.add(a);
    q.answers.push(a);
    return `${id} on ${questionId} by ${userId}`;
  }

  vote(userId: string, postId: string, dir: 1 | -1 | 0): string {
    const voter = this.user(userId);
    const post = this.post(postId);
    if (post.author === voter) return 'refused: cannot vote on your own post';
    const old = post.votes.get(userId) ?? 0;
    if (old === dir) return dir === 0 ? `refused: ${userId} has no vote on ${postId}` : `refused: ${userId} already ${dir === 1 ? 'upvoted' : 'downvoted'} ${postId}`;
    if (dir === -1 && voter.rep < this.rules.downvoteNeeds) return `refused: downvoting needs ${String(this.rules.downvoteNeeds)} reputation (${userId} has ${String(voter.rep)})`;
    // Changing a vote undoes the old vote's effect and applies the new one.
    post.author.adjust(this.rules.forVote(post, dir) - this.rules.forVote(post, old));
    if (dir === 0) post.votes.delete(userId);
    else post.votes.set(userId, dir);
    const verb = dir === 1 ? 'upvoted' : dir === -1 ? 'downvoted' : 'removed vote on';
    return `${userId} ${verb} ${postId} (score ${String(post.score())}); ${post.author.id} rep ${String(post.author.rep)}`;
  }

  accept(questionId: string, answerId: string, userId: string): string {
    const q = this.question(questionId);
    const a = q.answers.find((x) => x.id === answerId);
    if (a === undefined) throw new Error(`${answerId} is not an answer to ${questionId}`);
    if (q.author.id !== userId) return `refused: only ${q.author.id} can accept on ${questionId}`;
    if (q.accepted === a) return `refused: ${answerId} is already accepted`;
    const was = q.accepted;
    // Self-answers can be accepted but earn nothing.
    if (was !== null && was.author !== q.author) was.author.adjust(-this.rules.accepted);
    if (a.author !== q.author) a.author.adjust(this.rules.accepted);
    q.accepted = a;
    const prev = was === null ? '' : ` (was ${was.id})`;
    const old = was === null || was.author === a.author ? '' : `, ${was.author.id} rep ${String(was.author.rep)}`;
    return `${questionId} accepted ${answerId}${prev}; ${a.author.id} rep ${String(a.author.rep)}${old}`;
  }

  search(tag: string): string {
    const hits = this.questions.filter((q) => q.tags.includes(tag)).sort((a, b) => b.score() - a.score() || a.id.localeCompare(b.id));
    if (hits.length === 0) return `${tag}: no questions`;
    return `${tag}: ${hits.map((q) => `${q.id} (score ${String(q.score())}, ${String(q.answers.length)} answer${q.answers.length === 1 ? '' : 's'})`).join(', ')}`;
  }

  reputation(userId: string): string {
    return `${userId}: ${String(this.user(userId).rep)}`;
  }

  private add(p: Post): void {
    if (this.posts.has(p.id)) throw new Error(`Duplicate post ${p.id}`);
    this.posts.set(p.id, p);
  }
  private user(id: string): User {
    const u = this.users.get(id);
    if (u === undefined) throw new Error(`Unknown user ${id}`);
    return u;
  }
  private post(id: string): Post {
    const p = this.posts.get(id);
    if (p === undefined) throw new Error(`Unknown post ${id}`);
    return p;
  }
  private question(id: string): Question {
    const p = this.post(id);
    if (!(p instanceof Question)) throw new Error(`${id} is not a question`);
    return p;
  }
}

function simulate(ops: ReadonlyArray<QaOp>): string[] {
  const f = new Forum(new StandardRules());
  return ops.map((o) => {
    switch (o.op) {
      case 'user':
        return f.join(o.id);
      case 'ask':
        return f.ask(o.id, o.user, o.title, o.tags);
      case 'answer':
        return f.answer(o.id, o.question, o.user);
      case 'vote':
        return f.vote(o.user, o.post, o.dir);
      case 'accept':
        return f.accept(o.question, o.answer, o.user);
      case 'search':
        return f.search(o.tag);
      case 'rep':
        return f.reputation(o.user);
    }
  });
}

const source = { number: 35, title: 'Stack Overflow', level: 'Easy', origin: 'added-from-public-list' } as const;
const users = (...ids: string[]): QaOp[] => ids.map((id) => ({ op: 'user', id }));
const ask = (id: string, user: string, title: string, tags: string[]): QaOp => ({ op: 'ask', id, user, title, tags });
const answer = (id: string, question: string, user: string): QaOp => ({ op: 'answer', id, question, user });
const vote = (user: string, post: string, dir: 1 | -1 | 0): QaOp => ({ op: 'vote', user, post, dir });
const accept = (question: string, ans: string, user: string): QaOp => ({ op: 'accept', question, answer: ans, user });

export const l35: LldProblem<ReadonlyArray<QaOp>, string[]> = {
  id: 'lld-35',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — Stack Overflow', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/stack-overflow.md' },
    { label: 'grokking-the-object-oriented-design-interview — design Stack Overflow', url: 'https://github.com/tssovi/grokking-the-object-oriented-design-interview/blob/master/object-oriented-design-case-studies/design-stack-overflow.md' },
  ]),
  statement:
    'Design the core of a Q&A site: users ask tagged questions and answer them; anyone else can upvote, downvote (once they have enough reputation) or change their vote; the asker accepts one answer and can switch it. Reputation follows from votes and acceptances (+5 question upvote, +10 answer upvote, −2 downvote, +15 accepted). Questions can be searched by tag, best score first.',
  functional: ['Register users; ask with tags; answer.', 'Vote up, down or remove; one vote per user per post; no self-votes.', 'Downvoting needs 15 reputation.', 'Accept and switch the accepted answer; move the reputation.', 'Search by tag sorted by score.'],
  nonFunctional: ['Reputation always consistent with current votes.', 'Rules adjustable without changing voting code.', 'Reputation never below 1.'],
  clarifying: [
    { question: 'Does changing a vote count twice?', assumption: 'No; the old effect is removed before the new one is applied.' },
    { question: 'Self-accept?', assumption: 'Allowed, earns nothing.' },
    { question: 'Search ties?', assumption: 'Equal scores by id.' },
  ],
  entities: [
    { name: 'Forum', responsibility: 'Facade: users, posts, votes, acceptance, search.' },
    { name: 'User', responsibility: 'Identity and reputation.' },
    { name: 'Post', responsibility: 'Author, votes, score; worth of an upvote.' },
    { name: 'Question', responsibility: 'Title, tags, answers, accepted answer.' },
    { name: 'Answer', responsibility: 'Answer to one question.' },
    { name: 'ReputationRules', responsibility: 'Points per event and privileges.' },
    { name: 'StandardRules', responsibility: 'The default point values.' },
  ],
  relationships: [
    { from: 'Question', to: 'Post', kind: 'inheritance', multiplicity: '', why: 'A question is a votable post.' },
    { from: 'Answer', to: 'Post', kind: 'inheritance', multiplicity: '', why: 'An answer is a votable post.' },
    { from: 'Question', to: 'Answer', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'Answers to it; one may be accepted.' },
    { from: 'Post', to: 'User', kind: 'association', multiplicity: '0..* → 1', why: 'The author earns reputation.' },
    { from: 'Forum', to: 'Post', kind: 'composition', multiplicity: '1 → 0..*', why: 'All posts by id.' },
    { from: 'Forum', to: 'ReputationRules', kind: 'association', multiplicity: '1 → 1', why: 'Point values.' },
    { from: 'StandardRules', to: 'ReputationRules', kind: 'realization', multiplicity: '', why: 'One rule set.' },
  ],
  model: {
    types: [
      t('forum', 'Forum', 'class', ['join:qa', 'ask:qa', 'answer:qa', 'vote:qa', 'accept:qa', 'search:qa', 'reputation:qa'], [['users', 'user'], ['posts', 'post'], ['rules', 'rules']]),
      t('user', 'User', 'class', ['adjust:reputation']),
      t('post', 'Post', 'abstract', ['score:voting', 'upvoteWorth:voting'], [['author', 'user']]),
      t('q', 'Question', 'class', ['upvoteWorth:voting'], [['answers', 'a']], ['post']),
      t('a', 'Answer', 'class', ['upvoteWorth:voting'], [], ['post']),
      t('rules', 'ReputationRules', 'interface', ['forVote:reputation']),
      t('std', 'StandardRules', 'class', ['forVote:reputation'], [], ['rules']),
    ],
  },
  patterns: [
    { name: 'Inheritance with a polymorphic hook', where: 'Post.upvoteWorth()', why: 'Voting code is shared; each post type says what an upvote is worth.' },
    { name: 'Strategy', where: 'ReputationRules', why: 'Point values and privilege thresholds change over time.' },
    { name: 'Facade', where: 'Forum', why: 'One place enforces self-vote, privilege and acceptance rules.' },
  ],
  simulate,
  code: [
    { src: 'this.rep = Math.max(1, this.rep + delta);', what: 'Floor of 1.', why: 'Matches the familiar model and keeps privileges meaningful.', how: 'Applied on every change.' },
    { src: "return dir === 1 ? post.upvoteWorth() : dir === -1 ? -2 : 0;", what: 'Points for a vote direction.', why: 'One table for all vote effects.', how: 'Zero means no vote.' },
    { src: "if (post.author === voter) return 'refused: cannot vote on your own post';", what: 'No self-votes.', why: 'Users must not inflate their own reputation.', how: 'Checked before any vote state changes.' },
    { src: '// Changing a vote undoes the old vote\'s effect and applies the new one.', what: 'Delta = new − old.', why: 'Prevents reputation farming by flipping votes.', how: 'Works for add, change and remove.' },
    { src: '// Self-answers can be accepted but earn nothing.', what: 'No self-rewarding.', why: 'Accepting your own answer must not mint reputation.', how: 'Switching moves the 15 points.' },
  ],
  sample: [...users('ana', 'bo'), ask('Q1', 'ana', 'How to sort?', ['js']), vote('bo', 'Q1', 1)],
  cases: [
    {
      name: 'votes and acceptance build reputation',
      kind: 'example',
      input: [...users('ana', 'bo', 'cy'), ask('Q1', 'ana', 'How to sort?', ['js']), answer('A1', 'Q1', 'bo'), vote('bo', 'Q1', 1), vote('ana', 'A1', 1), vote('cy', 'A1', 1), accept('Q1', 'A1', 'ana'), { op: 'search', tag: 'js' }],
      expected: [
        'ana joined (1 rep)',
        'bo joined (1 rep)',
        'cy joined (1 rep)',
        'Q1 by ana: How to sort? [js]',
        'A1 on Q1 by bo',
        'bo upvoted Q1 (score 1); ana rep 6',
        'ana upvoted A1 (score 1); bo rep 11',
        'cy upvoted A1 (score 2); bo rep 21',
        'Q1 accepted A1; bo rep 36',
        'js: Q1 (score 1, 1 answer)',
      ],
      why: '1 + 10 + 10 + 15 = 36 for bo; 1 + 5 = 6 for ana.',
    },
    {
      name: 'switching acceptance, downvote, retracting',
      kind: 'edge',
      input: [...users('ana', 'bo', 'cy'), ask('Q1', 'ana', 'Index or not?', ['db']), answer('A1', 'Q1', 'bo'), answer('A2', 'Q1', 'cy'), vote('ana', 'A1', 1), vote('ana', 'A2', 1), vote('cy', 'A1', 1), accept('Q1', 'A1', 'ana'), accept('Q1', 'A2', 'ana'), vote('bo', 'A2', -1), vote('bo', 'A2', 0)],
      expected: [
        'ana joined (1 rep)',
        'bo joined (1 rep)',
        'cy joined (1 rep)',
        'Q1 by ana: Index or not? [db]',
        'A1 on Q1 by bo',
        'A2 on Q1 by cy',
        'ana upvoted A1 (score 1); bo rep 11',
        'ana upvoted A2 (score 1); cy rep 11',
        'cy upvoted A1 (score 2); bo rep 21',
        'Q1 accepted A1; bo rep 36',
        'Q1 accepted A2 (was A1); cy rep 26, bo rep 21',
        'bo downvoted A2 (score 0); cy rep 24',
        'bo removed vote on A2 (score 1); cy rep 26',
      ],
      why: 'Switching moves the 15 points; bo (21) may downvote; removing the vote gives back the 2.',
    },
    {
      name: 'self-vote, privilege, double vote, wrong accepter',
      kind: 'failure',
      input: [...users('ana', 'bo'), ask('Q1', 'ana', 'Why?', ['x']), answer('A1', 'Q1', 'bo'), vote('ana', 'Q1', 1), vote('ana', 'A1', -1), vote('ana', 'A1', 1), vote('ana', 'A1', 1), accept('Q1', 'A1', 'bo'), { op: 'search', tag: 'y' }, { op: 'rep', user: 'bo' }],
      expected: [
        'ana joined (1 rep)',
        'bo joined (1 rep)',
        'Q1 by ana: Why? [x]',
        'A1 on Q1 by bo',
        'refused: cannot vote on your own post',
        'refused: downvoting needs 15 reputation (ana has 1)',
        'ana upvoted A1 (score 1); bo rep 11',
        'refused: ana already upvoted A1',
        'refused: only ana can accept on Q1',
        'y: no questions',
        'bo: 11',
      ],
      why: 'Each refusal leaves votes and reputation unchanged.',
    },
  ],
  invalid: [
    { name: 'answer to an answer', input: [...users('a', 'b'), ask('Q1', 'a', 't', ['x']), answer('A1', 'Q1', 'b'), answer('A2', 'A1', 'a')], error: 'is not a question', why: 'Answers attach to questions only.' },
    { name: 'no tags', input: [...users('a'), ask('Q1', 'a', 't', [])], error: 'at least one tag', why: 'Search depends on tags.' },
    { name: 'accepting a foreign answer', input: [...users('a', 'b'), ask('Q1', 'a', 't', ['x']), ask('Q2', 'a', 'u', ['x']), answer('A1', 'Q2', 'b'), accept('Q1', 'A1', 'a')], error: 'is not an answer to Q1', why: 'Wrong question.' },
  ],
  edgeCases: ['A user whose reputation would fall below 1.', 'Re-accepting the same answer.', 'Questions with equal scores in search.', 'A vote change from down to up (+12 for an answer).'],
  extensions: ['Comments and edits with history.', 'Bounties that transfer reputation.', 'Closing duplicates.', 'Badges as observers of reputation events.'],
  alternatives: [
    { name: 'Store reputation as a sum recomputed from all votes', tradeoff: 'Always correct; expensive on every read.' },
    { name: 'One Post class with a type field', tradeoff: 'Fewer classes; type checks spread through the code.' },
  ],
  tradeoffs: [
    { decision: 'Reputation', chose: 'Incremental deltas', gaveUp: 'Self-healing recomputation.' },
    { decision: 'Downvote privilege', chose: 'Fixed threshold', gaveUp: 'Per-tag trust levels.' },
  ],
  hints: ['What do questions and answers have in common? What differs?', 'A user flips an upvote to a downvote. What should happen to the author’s reputation?', 'A Post base with votes and a worth hook, a rules object for points, and vote changes applied as new − old.'],
  rubric: [
    { dimension: 'Model', weak: 'Separate unrelated classes.', solid: 'Shared base.', strong: 'Base plus polymorphic worth; accepted answer on the question.' },
    { dimension: 'Voting', weak: 'Unlimited votes.', solid: 'One per user.', strong: 'Change/remove with correct deltas, no self-votes, privileges.' },
    { dimension: 'Reputation', weak: 'Hard-coded numbers.', solid: 'Constants.', strong: 'Rules object; acceptance switching moves points.' },
    { dimension: 'Search', weak: 'None.', solid: 'By tag.', strong: 'By tag with score ordering and ties.' },
  ],
  requirementChanges: [
    { change: 'Downvoting an answer costs the voter 1 point.', impact: 'Voter reputation changes too.', response: 'ReputationRules gains forVoter(post, dir); vote() applies both deltas.' },
    { change: 'Search by two tags.', impact: 'Intersection.', response: 'search(tags[]) filters questions containing all of them.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'An answer has one upvote from you. You change it to a downvote. Author’s change?', options: ['−12', '−2', '+8'], answer: 0, why: '−2 − 10 = −12.' },
    { competency: 'conceptual', prompt: 'Why compute vote effects as new − old instead of just applying the new vote?', answer: 'Otherwise changing or repeating votes would add effects multiple times and reputation would drift from the actual votes.', why: 'Keeps reputation consistent with current votes.' },
  ],
};
