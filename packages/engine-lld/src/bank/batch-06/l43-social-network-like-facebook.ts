import { lldCredit, t, type LldProblem } from '../types.js';

export type Audience = 'public' | 'friends' | 'me';

export type SocialOp =
  | { readonly op: 'join'; readonly user: string }
  | { readonly op: 'request'; readonly from: string; readonly to: string }
  | { readonly op: 'accept'; readonly user: string; readonly from: string }
  | { readonly op: 'unfriend'; readonly user: string; readonly other: string }
  | { readonly op: 'block'; readonly user: string; readonly other: string }
  | { readonly op: 'post'; readonly user: string; readonly text: string; readonly audience: Audience; readonly at: number }
  | { readonly op: 'like'; readonly user: string; readonly post: string }
  | { readonly op: 'comment'; readonly user: string; readonly post: string; readonly text: string }
  | { readonly op: 'comments'; readonly viewer: string; readonly post: string }
  | { readonly op: 'profile'; readonly viewer: string; readonly user: string }
  | { readonly op: 'feed'; readonly user: string; readonly limit: number };

const plural = (n: number, word: string): string => `${String(n)} ${word}${n === 1 ? '' : 's'}`;

class User {
  private readonly blocked = new Set<string>();
  constructor(readonly name: string) {}
  block(other: string): void {
    this.blocked.add(other);
  }
  blocks(other: string): boolean {
    return this.blocked.has(other);
  }
}

class FriendGraph {
  private readonly friends = new Map<string, Set<string>>();
  private readonly pending = new Set<string>();
  add(user: string): void {
    this.friends.set(user, new Set());
  }
  areFriends(a: string, b: string): boolean {
    return this.friends.get(a)?.has(b) ?? false;
  }
  hasPending(from: string, to: string): boolean {
    return this.pending.has(`${from}>${to}`);
  }
  request(from: string, to: string): void {
    this.pending.add(`${from}>${to}`);
  }
  /** Accepting consumes the request; friendship is stored in both directions so lookups stay O(1). */
  accept(user: string, from: string): boolean {
    if (!this.pending.delete(`${from}>${user}`)) return false;
    this.friends.get(user)?.add(from);
    this.friends.get(from)?.add(user);
    return true;
  }
  remove(a: string, b: string): boolean {
    this.pending.delete(`${a}>${b}`);
    this.pending.delete(`${b}>${a}`);
    const had = this.friends.get(a)?.delete(b) ?? false;
    this.friends.get(b)?.delete(a);
    return had;
  }
}

/** Who may see a post, given that blocks and authorship were already checked. */
interface AudiencePolicy {
  allows(viewer: User, author: User, graph: FriendGraph): boolean;
  label(): string;
}

class PublicAudience implements AudiencePolicy {
  allows(): boolean {
    return true;
  }
  label(): string {
    return 'public';
  }
}

class FriendsAudience implements AudiencePolicy {
  allows(viewer: User, author: User, graph: FriendGraph): boolean {
    return graph.areFriends(viewer.name, author.name);
  }
  label(): string {
    return 'friends only';
  }
}

class OnlyMeAudience implements AudiencePolicy {
  allows(): boolean {
    return false;
  }
  label(): string {
    return 'only me';
  }
}

class Comment {
  constructor(readonly author: User, readonly text: string) {}
  hiddenFrom(viewer: User): boolean {
    return viewer.blocks(this.author.name) || this.author.blocks(viewer.name);
  }
}

class Post {
  private readonly likes = new Set<string>();
  readonly comments: Comment[] = [];
  constructor(readonly id: string, readonly seq: number, readonly author: User, readonly text: string, readonly at: number, readonly audience: AudiencePolicy) {}
  like(user: string): number | null {
    if (this.likes.has(user)) return null;
    this.likes.add(user);
    return this.likes.size;
  }
  addComment(c: Comment): number {
    this.comments.push(c);
    return this.comments.length;
  }
  short(withAuthor: boolean): string {
    return `${this.id}${withAuthor ? ` ${this.author.name}` : ''} "${this.text}"`;
  }
}

/** Orders the posts a viewer is allowed to see. */
interface FeedRanking {
  rank(posts: ReadonlyArray<Post>): Post[];
}

class ChronologicalFeed implements FeedRanking {
  rank(posts: ReadonlyArray<Post>): Post[] {
    return [...posts].sort((a, b) => b.at - a.at || b.seq - a.seq);
  }
}

class SocialNetwork {
  private readonly users = new Map<string, User>();
  private readonly graph = new FriendGraph();
  private readonly posts = new Map<string, Post>();
  private readonly ranking: FeedRanking = new ChronologicalFeed();

  join(name: string): string {
    if (this.users.has(name)) return `refused: ${name} already exists`;
    this.users.set(name, new User(name));
    this.graph.add(name);
    return `${name} joined`;
  }

  request(from: string, to: string): string {
    const a = this.user(from);
    const b = this.user(to);
    if (from === to) return 'refused: cannot befriend yourself';
    if (a.blocks(to) || b.blocks(from)) return `refused: ${from} cannot reach ${to}`;
    if (this.graph.areFriends(from, to)) return `refused: ${from} and ${to} are already friends`;
    if (this.graph.hasPending(from, to)) return `refused: request ${from} → ${to} already pending`;
    // Crossed requests: if the other person already asked, asking back is the same as accepting.
    if (this.graph.accept(from, to)) return `${from} → ${to}: ${to} had already asked; now friends`;
    this.graph.request(from, to);
    return `${from} → ${to}: friend request sent`;
  }

  accept(user: string, from: string): string {
    this.user(user);
    this.user(from);
    return this.graph.accept(user, from) ? `${user} accepted ${from}; now friends` : `refused: no request from ${from} to ${user}`;
  }

  unfriend(user: string, other: string): string {
    this.user(user);
    this.user(other);
    return this.graph.remove(user, other) ? `${user} and ${other} are no longer friends` : `refused: ${user} and ${other} are not friends`;
  }

  block(user: string, other: string): string {
    const u = this.user(user);
    this.user(other);
    if (u.blocks(other)) return `refused: ${user} already blocked ${other}`;
    u.block(other);
    return `${user} blocked ${other}${this.graph.remove(user, other) ? '; friendship removed' : ''}`;
  }

  post(user: string, text: string, audience: Audience, at: number): string {
    const u = this.user(user);
    if (!Number.isInteger(at) || at < 0) throw new Error('Invalid time');
    const policy = audience === 'public' ? new PublicAudience() : audience === 'friends' ? new FriendsAudience() : new OnlyMeAudience();
    const seq = this.posts.size + 1;
    const p = new Post(`p${String(seq)}`, seq, u, text, at, policy);
    this.posts.set(p.id, p);
    return `${p.id} by ${user} (${policy.label()})`;
  }

  like(user: string, postId: string): string {
    const u = this.user(user);
    const p = this.postById(postId);
    if (!this.canSee(u, p)) return `refused: ${user} cannot see ${postId}`;
    const n = p.like(user);
    return n === null ? `refused: ${user} already liked ${postId}` : `${user} liked ${postId} (${plural(n, 'like')})`;
  }

  comment(user: string, postId: string, text: string): string {
    const u = this.user(user);
    const p = this.postById(postId);
    if (!this.canSee(u, p)) return `refused: ${user} cannot see ${postId}`;
    return `${user} commented on ${postId} (${plural(p.addComment(new Comment(u, text)), 'comment')})`;
  }

  comments(viewer: string, postId: string): string {
    const v = this.user(viewer);
    const p = this.postById(postId);
    if (!this.canSee(v, p)) return `refused: ${viewer} cannot see ${postId}`;
    const shown = p.comments.filter((c) => !c.hiddenFrom(v));
    return `${postId} comments for ${viewer}: ${shown.length === 0 ? 'none' : shown.map((c) => `${c.author.name} "${c.text}"`).join(', ')}`;
  }

  profile(viewer: string, user: string): string {
    const v = this.user(viewer);
    const u = this.user(user);
    const visible = this.ranking.rank([...this.posts.values()].filter((p) => p.author === u && this.canSee(v, p)));
    return `${user} as seen by ${viewer}: ${visible.length === 0 ? 'nothing visible' : visible.map((p) => p.short(false)).join(', ')}`;
  }

  feed(user: string, limit: number): string {
    const v = this.user(user);
    if (!Number.isInteger(limit) || limit < 1) throw new Error('Invalid limit');
    const candidates = [...this.posts.values()].filter((p) => (p.author === v || this.graph.areFriends(user, p.author.name)) && this.canSee(v, p));
    const top = this.ranking.rank(candidates).slice(0, limit);
    return `feed for ${user}: ${top.length === 0 ? 'empty' : top.map((p) => p.short(true)).join(', ')}`;
  }

  /** One rule for every read: the author always sees, a block in either direction hides, then the audience decides. */
  private canSee(viewer: User, p: Post): boolean {
    if (viewer === p.author) return true;
    if (viewer.blocks(p.author.name) || p.author.blocks(viewer.name)) return false;
    return p.audience.allows(viewer, p.author, this.graph);
  }

  private user(name: string): User {
    const u = this.users.get(name);
    if (u === undefined) throw new Error(`Unknown user ${name}`);
    return u;
  }

  private postById(id: string): Post {
    const p = this.posts.get(id);
    if (p === undefined) throw new Error(`Unknown post ${id}`);
    return p;
  }
}

function simulate(ops: ReadonlyArray<SocialOp>): string[] {
  const n = new SocialNetwork();
  return ops.map((o) => {
    switch (o.op) {
      case 'join':
        return n.join(o.user);
      case 'request':
        return n.request(o.from, o.to);
      case 'accept':
        return n.accept(o.user, o.from);
      case 'unfriend':
        return n.unfriend(o.user, o.other);
      case 'block':
        return n.block(o.user, o.other);
      case 'post':
        return n.post(o.user, o.text, o.audience, o.at);
      case 'like':
        return n.like(o.user, o.post);
      case 'comment':
        return n.comment(o.user, o.post, o.text);
      case 'comments':
        return n.comments(o.viewer, o.post);
      case 'profile':
        return n.profile(o.viewer, o.user);
      case 'feed':
        return n.feed(o.user, o.limit);
    }
  });
}

const source = { number: 43, title: 'Social Network like Facebook', level: 'Medium', origin: 'added-from-public-list' } as const;
const join = (...users: string[]): SocialOp[] => users.map((user) => ({ op: 'join', user }));

export const l43: LldProblem<ReadonlyArray<SocialOp>, string[]> = {
  id: 'lld-43',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — social networking service', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/social-networking-service.md' },
    { label: 'Grokking OOD (tssovi) — design Facebook', url: 'https://github.com/tssovi/grokking-the-object-oriented-design-interview/blob/master/object-oriented-design-case-studies/design-facebook.md' },
  ]),
  statement:
    'Design the core of a social network: users send and accept friend requests (crossed requests become friendships), post with an audience of public, friends only or only me, like and comment, and block each other. A news feed shows the newest posts from yourself and your friends that you are allowed to see, and one visibility rule governs every read: feed, profile, likes and comments.',
  functional: ['Join, request, accept, unfriend, block.', 'Post with an audience (public / friends / only me).', 'Like once; comment.', 'View a profile and a post’s comments as a given viewer.', 'Newest-first feed of own and friends’ visible posts, with a limit.'],
  nonFunctional: ['Privacy rules in one place — no read path may bypass them.', 'Feed ranking replaceable.', 'Friendship lookups O(1).'],
  clarifying: [
    { question: 'Does blocking remove the friendship?', assumption: 'Yes, and pending requests both ways.' },
    { question: 'Does a block hide public posts too?', assumption: 'Yes, in both directions.' },
    { question: 'Are non-friends’ public posts in the feed?', assumption: 'No; they are visible on the profile only.' },
  ],
  entities: [
    { name: 'SocialNetwork', responsibility: 'Entry point; holds the visibility rule.' },
    { name: 'User', responsibility: 'Identity and own block list.' },
    { name: 'FriendGraph', responsibility: 'Friendships and pending requests.' },
    { name: 'Post', responsibility: 'Text, time, audience, likes, comments.' },
    { name: 'Comment', responsibility: 'Author and text; hidden across blocks.' },
    { name: 'AudiencePolicy', responsibility: 'Who may see a post.' },
    { name: 'PublicAudience', responsibility: 'Everyone (not blocked).' },
    { name: 'FriendsAudience', responsibility: 'Friends of the author.' },
    { name: 'OnlyMeAudience', responsibility: 'Nobody but the author.' },
    { name: 'FeedRanking', responsibility: 'Orders visible posts.' },
    { name: 'ChronologicalFeed', responsibility: 'Newest first.' },
  ],
  relationships: [
    { from: 'SocialNetwork', to: 'User', kind: 'composition', multiplicity: '1 → 0..*', why: 'Registered members.' },
    { from: 'SocialNetwork', to: 'FriendGraph', kind: 'composition', multiplicity: '1 → 1', why: 'All friendships in one structure.' },
    { from: 'SocialNetwork', to: 'Post', kind: 'composition', multiplicity: '1 → 0..*', why: 'Everything ever posted.' },
    { from: 'Post', to: 'User', kind: 'association', multiplicity: '0..* → 1', why: 'The author.' },
    { from: 'Post', to: 'AudiencePolicy', kind: 'association', multiplicity: '1 → 1', why: 'Chosen at posting time.' },
    { from: 'Post', to: 'Comment', kind: 'composition', multiplicity: '1 → 0..*', why: 'Comments live with the post.' },
    { from: 'FriendsAudience', to: 'FriendGraph', kind: 'dependency', multiplicity: '', why: 'Asks whether two users are friends.' },
    { from: 'PublicAudience', to: 'AudiencePolicy', kind: 'realization', multiplicity: '', why: 'Open to everyone.' },
    { from: 'FriendsAudience', to: 'AudiencePolicy', kind: 'realization', multiplicity: '', why: 'Friends of the author.' },
    { from: 'OnlyMeAudience', to: 'AudiencePolicy', kind: 'realization', multiplicity: '', why: 'Private drafts or diaries.' },
    { from: 'ChronologicalFeed', to: 'FeedRanking', kind: 'realization', multiplicity: '', why: 'The simplest ranking.' },
  ],
  model: {
    types: [
      t('net', 'SocialNetwork', 'class', ['request:friends', 'accept:friends', 'block:friends', 'post:content', 'like:content', 'comment:content', 'profile:reading', 'feed:reading', '-canSee:privacy'], [['users', 'user'], ['graph', 'graph'], ['posts', 'post'], ['ranking', 'rank']]),
      t('user', 'User', 'class', ['block:privacy', 'blocks:privacy']),
      t('graph', 'FriendGraph', 'class', ['areFriends:friends', 'request:friends', 'accept:friends', 'remove:friends']),
      t('post', 'Post', 'class', ['like:content', 'addComment:content', 'short:content'], [['author', 'user'], ['audience', 'aud'], ['comments', 'comment']]),
      t('comment', 'Comment', 'class', ['hiddenFrom:privacy'], [['author', 'user']]),
      t('aud', 'AudiencePolicy', 'interface', ['allows:privacy', 'label:privacy']),
      t('pub', 'PublicAudience', 'class', ['allows:privacy'], [], ['aud']),
      t('fr', 'FriendsAudience', 'class', ['allows:privacy'], [], ['aud']),
      t('me', 'OnlyMeAudience', 'class', ['allows:privacy'], [], ['aud']),
      t('rank', 'FeedRanking', 'interface', ['rank:reading']),
      t('chrono', 'ChronologicalFeed', 'class', ['rank:reading'], [], ['rank']),
    ],
  },
  patterns: [
    { name: 'Strategy', where: 'AudiencePolicy', why: 'New audiences (close friends, custom lists) without touching the read paths.' },
    { name: 'Strategy', where: 'FeedRanking', why: 'Swap chronological for engagement ranking.' },
    { name: 'Single policy decision point', where: 'SocialNetwork.canSee', why: 'Every read goes through one check, so no path leaks a private post.' },
  ],
  simulate,
  code: [
    { src: '/** Accepting consumes the request; friendship is stored in both directions so lookups stay O(1). */', what: 'Symmetric friendship.', why: 'Feed building asks “are we friends?” constantly.', how: 'Each user has a set of friends.' },
    { src: 'return viewer.blocks(this.author.name) || this.author.blocks(viewer.name);', what: 'Comment hiding.', why: 'You should not see comments from someone you blocked.', how: 'Hidden per viewer, not deleted.' },
    { src: 'if (a.blocks(to) || b.blocks(from)) return `refused: ${from} cannot reach ${to}`;', what: 'Blocks stop requests.', why: 'A blocked user must not be able to reach out again.', how: 'Checked both directions.' },
    { src: '// Crossed requests: if the other person already asked, asking back is the same as accepting.', what: 'Crossed requests.', why: 'Two pending requests in opposite directions make no sense.', how: 'Try to accept the opposite request first.' },
    { src: '/** One rule for every read: the author always sees, a block in either direction hides, then the audience decides. */', what: 'Central visibility rule.', why: 'Privacy bugs come from read paths that forget a check.', how: 'Feed, profile, like, comment and comments all call it.' },
  ],
  sample: [...join('ana', 'bo'), { op: 'post', user: 'ana', text: 'hi', audience: 'public', at: 1 }, { op: 'profile', viewer: 'bo', user: 'ana' }],
  cases: [
    {
      name: 'audiences, feed and likes',
      kind: 'example',
      input: [
        ...join('ana', 'bo', 'cy'),
        { op: 'request', from: 'ana', to: 'bo' },
        { op: 'accept', user: 'bo', from: 'ana' },
        { op: 'post', user: 'ana', text: 'hello friends', audience: 'friends', at: 1 },
        { op: 'post', user: 'cy', text: 'public news', audience: 'public', at: 2 },
        { op: 'post', user: 'bo', text: 'my diary', audience: 'me', at: 3 },
        { op: 'post', user: 'bo', text: 'lunch?', audience: 'friends', at: 4 },
        { op: 'feed', user: 'bo', limit: 10 },
        { op: 'like', user: 'cy', post: 'p1' },
        { op: 'profile', viewer: 'cy', user: 'ana' },
        { op: 'like', user: 'bo', post: 'p1' },
        { op: 'like', user: 'bo', post: 'p1' },
        { op: 'comment', user: 'ana', post: 'p4', text: 'yes!' },
        { op: 'feed', user: 'ana', limit: 2 },
      ],
      expected: [
        'ana joined',
        'bo joined',
        'cy joined',
        'ana → bo: friend request sent',
        'bo accepted ana; now friends',
        'p1 by ana (friends only)',
        'p2 by cy (public)',
        'p3 by bo (only me)',
        'p4 by bo (friends only)',
        'feed for bo: p4 bo "lunch?", p3 bo "my diary", p1 ana "hello friends"',
        'refused: cy cannot see p1',
        'ana as seen by cy: nothing visible',
        'bo liked p1 (1 like)',
        'refused: bo already liked p1',
        'ana commented on p4 (1 comment)',
        'feed for ana: p4 bo "lunch?", p1 ana "hello friends"',
      ],
      why: 'bo sees his own private post but ana does not; cy is not a friend, so neither friends-only post reaches him, and his public post is not in bo’s feed.',
    },
    {
      name: 'crossed requests, unfriend changes what a profile shows',
      kind: 'edge',
      input: [
        ...join('ana', 'bo'),
        { op: 'request', from: 'ana', to: 'bo' },
        { op: 'request', from: 'ana', to: 'bo' },
        { op: 'request', from: 'bo', to: 'ana' },
        { op: 'request', from: 'ana', to: 'bo' },
        { op: 'post', user: 'ana', text: 'friends pic', audience: 'friends', at: 1 },
        { op: 'post', user: 'ana', text: 'open post', audience: 'public', at: 2 },
        { op: 'profile', viewer: 'bo', user: 'ana' },
        { op: 'unfriend', user: 'bo', other: 'ana' },
        { op: 'profile', viewer: 'bo', user: 'ana' },
        { op: 'feed', user: 'bo', limit: 5 },
        { op: 'request', from: 'ana', to: 'ana' },
      ],
      expected: [
        'ana joined',
        'bo joined',
        'ana → bo: friend request sent',
        'refused: request ana → bo already pending',
        'bo → ana: ana had already asked; now friends',
        'refused: ana and bo are already friends',
        'p1 by ana (friends only)',
        'p2 by ana (public)',
        'ana as seen by bo: p2 "open post", p1 "friends pic"',
        'bo and ana are no longer friends',
        'ana as seen by bo: p2 "open post"',
        'feed for bo: empty',
        'refused: cannot befriend yourself',
      ],
      why: 'Visibility is computed at read time, so unfriending immediately hides the friends-only post; non-friends’ public posts appear on the profile, not the feed.',
    },
    {
      name: 'blocking hides posts and comments both ways',
      kind: 'failure',
      input: [
        ...join('ana', 'bo', 'cy'),
        { op: 'request', from: 'ana', to: 'bo' },
        { op: 'accept', user: 'bo', from: 'ana' },
        { op: 'request', from: 'ana', to: 'cy' },
        { op: 'accept', user: 'cy', from: 'ana' },
        { op: 'post', user: 'ana', text: 'party at 8', audience: 'public', at: 1 },
        { op: 'comment', user: 'bo', post: 'p1', text: 'count me in' },
        { op: 'comment', user: 'cy', post: 'p1', text: 'me too' },
        { op: 'block', user: 'ana', other: 'bo' },
        { op: 'like', user: 'bo', post: 'p1' },
        { op: 'comments', viewer: 'cy', post: 'p1' },
        { op: 'comments', viewer: 'ana', post: 'p1' },
        { op: 'request', from: 'bo', to: 'ana' },
        { op: 'feed', user: 'cy', limit: 5 },
      ],
      expected: [
        'ana joined',
        'bo joined',
        'cy joined',
        'ana → bo: friend request sent',
        'bo accepted ana; now friends',
        'ana → cy: friend request sent',
        'cy accepted ana; now friends',
        'p1 by ana (public)',
        'bo commented on p1 (1 comment)',
        'cy commented on p1 (2 comments)',
        'ana blocked bo; friendship removed',
        'refused: bo cannot see p1',
        'p1 comments for cy: bo "count me in", cy "me too"',
        'p1 comments for ana: cy "me too"',
        'refused: bo cannot reach ana',
        'feed for cy: p1 ana "party at 8"',
      ],
      why: 'The block hides even a public post from bo and hides bo’s comment from ana, while cy, who blocked nobody, still sees both comments.',
    },
  ],
  invalid: [
    { name: 'unknown user', input: [{ op: 'request', from: 'ana', to: 'bo' }], error: 'Unknown user', why: 'Users must join first.' },
    { name: 'unknown post', input: [...join('ana'), { op: 'like', user: 'ana', post: 'p9' }], error: 'Unknown post', why: 'No such post id.' },
    { name: 'negative time', input: [...join('ana'), { op: 'post', user: 'ana', text: 'x', audience: 'public', at: -1 }], error: 'Invalid time', why: 'Feed order relies on valid times.' },
  ],
  edgeCases: ['Accept with no pending request.', 'Blocking someone you are not friends with.', 'Two posts with the same time (later id first).', 'Feed limit smaller than the number of visible posts.'],
  extensions: ['Fan-out on write (precomputed feeds) for scale, fan-out on read for celebrities.', 'Custom friend lists as audiences.', 'Groups and pages.', 'Notifications for likes and comments.'],
  alternatives: [
    { name: 'Store visibility as precomputed per-viewer lists', tradeoff: 'Fast reads; every friendship change must rewrite them.' },
    { name: 'Follow model (asymmetric) instead of friendship', tradeoff: 'Simpler requests; different privacy meaning.' },
  ],
  tradeoffs: [
    { decision: 'Feed building', chose: 'Compute on read', gaveUp: 'Fast reads for users with many friends.' },
    { decision: 'Privacy check', chose: 'One central rule at read time', gaveUp: 'Per-path optimisations.' },
  ],
  hints: ['Where should the “can this viewer see this post?” decision live?', 'What happens when two people send each other requests?', 'A FriendGraph, posts with an AudiencePolicy, one canSee rule (author, then blocks, then audience) used by every read, and a ranking strategy for the feed.'],
  rubric: [
    { dimension: 'Privacy', weak: 'Checked in some places.', solid: 'Checked on feed and profile.', strong: 'One rule used by every read, blocks both ways.' },
    { dimension: 'Friendship', weak: 'Instant add.', solid: 'Request/accept.', strong: 'Crossed requests, unfriend, block clean-up.' },
    { dimension: 'Feed', weak: 'All posts.', solid: 'Friends’ posts.', strong: 'Own + friends, visibility-filtered, ranked, limited.' },
    { dimension: 'Design', weak: 'One class.', solid: 'Graph split out.', strong: 'Audience and ranking strategies, comment hiding per viewer.' },
  ],
  requirementChanges: [
    { change: '“Close friends” audience.', impact: 'New audience.', response: 'A CloseFriendsAudience reading a per-author list; canSee unchanged.' },
    { change: 'Rank by engagement.', impact: 'New ranking.', response: 'An EngagementFeed strategy using likes, comments and age.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'ana posts publicly, then blocks bo. Can bo like the post?', options: ['No', 'Yes, it is public', 'Only if they were friends'], answer: 0, why: 'Blocks are checked before the audience.' },
    { competency: 'diagnostic', prompt: 'A friends-only post shows up in search results for strangers. What is the likely design flaw?', answer: 'The search path checks visibility on its own (or not at all) instead of using the single canSee rule.', why: 'One decision point prevents leaks.' },
  ],
};
