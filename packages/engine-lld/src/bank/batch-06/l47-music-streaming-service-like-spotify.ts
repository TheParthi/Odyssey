import { lldCredit, t, type LldProblem } from '../types.js';

export type RepeatMode = 'off' | 'all' | 'one';

export type MusicOp =
  | { readonly op: 'track'; readonly id: string; readonly title: string; readonly artist: string; readonly secs: number }
  | { readonly op: 'user'; readonly name: string; readonly tier: 'free' | 'premium' }
  | { readonly op: 'playlist'; readonly user: string; readonly name: string; readonly tracks: ReadonlyArray<string> }
  | { readonly op: 'share'; readonly owner: string; readonly playlist: string; readonly with: string }
  | { readonly op: 'add'; readonly user: string; readonly playlist: string; readonly track: string }
  | { readonly op: 'play'; readonly user: string; readonly playlist: string }
  | { readonly op: 'queue'; readonly user: string; readonly track: string }
  | { readonly op: 'end'; readonly user: string }
  | { readonly op: 'skip'; readonly user: string; readonly listened: number }
  | { readonly op: 'repeat'; readonly user: string; readonly mode: RepeatMode }
  | { readonly op: 'shuffle'; readonly user: string; readonly seed: number }
  | { readonly op: 'plays' };

const COUNTED_AFTER_SECS = 30;

class Track {
  constructor(readonly id: string, readonly title: string, readonly artist: string, readonly secs: number) {}
  label(): string {
    return `${this.id} "${this.title}" (${this.artist})`;
  }
  length(): string {
    return `${String(Math.floor(this.secs / 60))}:${String(this.secs % 60).padStart(2, '0')}`;
  }
}

/** What a subscription tier allows. */
interface Tier {
  name(): string;
  skipsPerSession(): number | null;
  adEvery(): number | null;
}

class FreeTier implements Tier {
  name(): string {
    return 'free';
  }
  skipsPerSession(): number | null {
    return 2;
  }
  adEvery(): number | null {
    return 2;
  }
}

class PremiumTier implements Tier {
  name(): string {
    return 'premium';
  }
  skipsPerSession(): number | null {
    return null;
  }
  adEvery(): number | null {
    return null;
  }
}

class User {
  constructor(readonly name: string, readonly tier: Tier) {}
  describe(): string {
    return `${this.name} joined (${this.tier.name()})`;
  }
}

class Playlist {
  private readonly collaborators = new Set<User>();
  readonly tracks: Track[];
  constructor(readonly name: string, readonly owner: User, tracks: ReadonlyArray<Track>) {
    this.tracks = [...tracks];
  }
  canEdit(u: User): boolean {
    return u === this.owner || this.collaborators.has(u);
  }
  share(u: User): void {
    this.collaborators.add(u);
  }
  add(t: Track): number {
    this.tracks.push(t);
    return this.tracks.length;
  }
}

/** Decides the order of a playing context. */
interface PlaybackOrder {
  arrange(tracks: ReadonlyArray<Track>, first: Track): Track[];
}

class SequentialOrder implements PlaybackOrder {
  arrange(tracks: ReadonlyArray<Track>, _first: Track): Track[] {
    return [...tracks];
  }
}

class ShuffledOrder implements PlaybackOrder {
  constructor(private seed: number) {}
  /** Fisher–Yates with a tiny seeded generator, so a given seed always gives the same order. */
  arrange(tracks: ReadonlyArray<Track>, first: Track): Track[] {
    const rest = tracks.filter((x) => x !== first);
    for (let i = rest.length - 1; i >= 1; i -= 1) {
      this.seed = (this.seed * 7 + 3) % 11;
      const j = this.seed % (i + 1);
      [rest[i], rest[j]] = [rest[j] as Track, rest[i] as Track];
    }
    return [first, ...rest];
  }
}

/** Royalty rule: a play counts when the track ends or is listened to for at least 30 seconds. */
class PlayCounter {
  private readonly counts = new Map<Track, number>();
  record(track: Track, listened: number | null): boolean {
    if (listened !== null && listened < COUNTED_AFTER_SECS) return false;
    this.counts.set(track, (this.counts.get(track) ?? 0) + 1);
    return true;
  }
  report(catalogue: ReadonlyArray<Track>): string {
    return `plays: ${catalogue.map((x) => `${x.id} ${String(this.counts.get(x) ?? 0)}`).join(', ')}`;
  }
}

class Player {
  private order: Track[] = [];
  private pos = 0;
  private current: Track | null = null;
  private contextName = '';
  private readonly queue: Track[] = [];
  private repeat: RepeatMode = 'off';
  private skipsUsed = 0;
  private sinceAd = 0;
  constructor(readonly user: User, private readonly counter: PlayCounter) {}

  play(p: Playlist): string {
    if (p.tracks.length === 0) return `refused: ${p.name} is empty`;
    // Playing takes a snapshot of the playlist; later edits apply to the next play.
    this.order = new SequentialOrder().arrange(p.tracks, p.tracks[0] as Track);
    this.pos = 0;
    this.contextName = p.name;
    this.current = this.order[0] ?? null;
    this.skipsUsed = 0;
    return `${this.user.name}: now playing ${this.playing().label()}`;
  }

  enqueue(t: Track): string {
    this.queue.push(t);
    return `${this.user.name} queued ${t.id} (${String(this.queue.length)} in queue)`;
  }

  end(): string {
    const cur = this.current;
    if (cur === null) return `refused: ${this.user.name} is not playing anything`;
    const counted = this.counter.record(cur, null);
    return `${this.user.name}: ${cur.id} played${this.advance(true, counted)}`;
  }

  skip(listened: number): string {
    const cur = this.current;
    if (cur === null) return `refused: ${this.user.name} is not playing anything`;
    if (!Number.isInteger(listened) || listened < 0 || listened > cur.secs) throw new Error('Invalid listen time');
    const limit = this.user.tier.skipsPerSession();
    if (limit !== null && this.skipsUsed >= limit) return `refused: ${this.user.name} has no skips left (${this.user.tier.name()} tier: ${String(limit)} per session)`;
    this.skipsUsed += 1;
    const counted = this.counter.record(cur, listened);
    return `${this.user.name}: skipped ${cur.id} after ${String(listened)} s (${counted ? 'counted' : 'not counted'})${this.advance(false, counted)}`;
  }

  setRepeat(mode: RepeatMode): string {
    this.repeat = mode;
    return `${this.user.name}: repeat ${mode}`;
  }

  shuffle(seed: number): string {
    const cur = this.current;
    if (cur === null) return `refused: ${this.user.name} is not playing anything`;
    this.order = new ShuffledOrder(seed).arrange(this.order, cur);
    this.pos = 0;
    return `${this.user.name}: shuffle on (seed ${String(seed)}), up next ${this.order.slice(1).map((x) => x.id).join(', ')}`;
  }

  /** Next track: repeat-one (natural end only), then the user's queue, then the context, wrapping on repeat-all. */
  private advance(natural: boolean, counted: boolean): string {
    let next: Track | null = null;
    if (natural && this.repeat === 'one') next = this.current;
    else if (this.queue.length > 0) next = this.queue.shift() ?? null;
    else if (this.pos + 1 < this.order.length) {
      this.pos += 1;
      next = this.order[this.pos] ?? null;
    } else if (this.repeat === 'all') {
      this.pos = 0;
      next = this.order[0] ?? null;
    }
    this.current = next;
    if (next === null) return `; end of ${this.contextName}`;
    const every = this.user.tier.adEvery();
    let ad = '';
    if (counted && every !== null) {
      this.sinceAd += 1;
      if (this.sinceAd >= every) {
        this.sinceAd = 0;
        ad = '; ad break';
      }
    }
    return `${ad}; now playing ${next.label()}`;
  }

  private playing(): Track {
    if (this.current === null) throw new Error('Nothing playing');
    return this.current;
  }
}

class StreamingService {
  private readonly tracks = new Map<string, Track>();
  private readonly users = new Map<string, User>();
  private readonly playlists = new Map<string, Playlist>();
  private readonly players = new Map<User, Player>();
  private readonly counter = new PlayCounter();

  addTrack(id: string, title: string, artist: string, secs: number): string {
    if (!Number.isInteger(secs) || secs < 1) throw new Error('Track length must be positive');
    const tr = new Track(id, title, artist, secs);
    this.tracks.set(id, tr);
    return `track ${id} "${title}" by ${artist} (${tr.length()})`;
  }

  addUser(name: string, tier: 'free' | 'premium'): string {
    const u = new User(name, tier === 'free' ? new FreeTier() : new PremiumTier());
    this.users.set(name, u);
    return u.describe();
  }

  createPlaylist(user: string, name: string, ids: ReadonlyArray<string>): string {
    const u = this.user(user);
    if (this.playlists.has(name)) return `refused: playlist ${name} exists`;
    this.playlists.set(name, new Playlist(name, u, ids.map((id) => this.track(id))));
    return `${user} created ${name} (${String(ids.length)} tracks)`;
  }

  share(owner: string, name: string, other: string): string {
    const o = this.user(owner);
    const p = this.playlist(name);
    if (p.owner !== o) return `refused: only ${p.owner.name} can share ${name}`;
    p.share(this.user(other));
    return `${owner} shared ${name} with ${other}`;
  }

  add(user: string, name: string, trackId: string): string {
    const u = this.user(user);
    const p = this.playlist(name);
    const tr = this.track(trackId);
    if (!p.canEdit(u)) return `refused: ${user} cannot edit ${name}`;
    return `${user} added ${trackId} to ${name} (${String(p.add(tr))} tracks)`;
  }

  player(user: string): Player {
    const u = this.user(user);
    let p = this.players.get(u);
    if (p === undefined) {
      p = new Player(u, this.counter);
      this.players.set(u, p);
    }
    return p;
  }

  playlist(name: string): Playlist {
    const p = this.playlists.get(name);
    if (p === undefined) throw new Error(`Unknown playlist ${name}`);
    return p;
  }

  track(id: string): Track {
    const tr = this.tracks.get(id);
    if (tr === undefined) throw new Error(`Unknown track ${id}`);
    return tr;
  }

  plays(): string {
    return this.counter.report([...this.tracks.values()]);
  }

  private user(name: string): User {
    const u = this.users.get(name);
    if (u === undefined) throw new Error(`Unknown user ${name}`);
    return u;
  }
}

function simulate(ops: ReadonlyArray<MusicOp>): string[] {
  const s = new StreamingService();
  return ops.map((o) => {
    switch (o.op) {
      case 'track':
        return s.addTrack(o.id, o.title, o.artist, o.secs);
      case 'user':
        return s.addUser(o.name, o.tier);
      case 'playlist':
        return s.createPlaylist(o.user, o.name, o.tracks);
      case 'share':
        return s.share(o.owner, o.playlist, o.with);
      case 'add':
        return s.add(o.user, o.playlist, o.track);
      case 'play':
        return s.player(o.user).play(s.playlist(o.playlist));
      case 'queue':
        return s.player(o.user).enqueue(s.track(o.track));
      case 'end':
        return s.player(o.user).end();
      case 'skip':
        return s.player(o.user).skip(o.listened);
      case 'repeat':
        return s.player(o.user).setRepeat(o.mode);
      case 'shuffle':
        return s.player(o.user).shuffle(o.seed);
      case 'plays':
        return s.plays();
    }
  });
}

const source = { number: 47, title: 'Music Streaming Service like Spotify', level: 'Hard', origin: 'added-from-public-list' } as const;
const SETUP: MusicOp[] = [
  { op: 'track', id: 't1', title: 'Dawn', artist: 'Mira', secs: 200 },
  { op: 'track', id: 't2', title: 'Tide', artist: 'Mira', secs: 180 },
  { op: 'track', id: 't3', title: 'Ember', artist: 'Kofi', secs: 240 },
  { op: 'track', id: 't4', title: 'Echo', artist: 'Kofi', secs: 210 },
  { op: 'user', name: 'ana', tier: 'premium' },
  { op: 'user', name: 'bo', tier: 'free' },
  { op: 'playlist', user: 'ana', name: 'Road', tracks: ['t1', 't2', 't3'] },
];
const SETUP_LINES = [
  'track t1 "Dawn" by Mira (3:20)',
  'track t2 "Tide" by Mira (3:00)',
  'track t3 "Ember" by Kofi (4:00)',
  'track t4 "Echo" by Kofi (3:30)',
  'ana joined (premium)',
  'bo joined (free)',
  'ana created Road (3 tracks)',
];
const end = (user: string): MusicOp => ({ op: 'end', user });
const skip = (user: string, listened: number): MusicOp => ({ op: 'skip', user, listened });

export const l47: LldProblem<ReadonlyArray<MusicOp>, string[]> = {
  id: 'lld-47',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — music streaming service', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/music-streaming-service.md' },
    { label: 'LeetCode Discuss — Spotify LLD', url: 'https://leetcode.com/discuss/post/7246970/spotify-lld-by-anonymous_user-vdon/' },
  ]),
  statement:
    'Design the playback core of a music streaming service: a track catalogue, playlists with owners and collaborators, and a per-user player with a play-next queue, repeat modes (off, all, one), seeded shuffle, and subscription tiers — free users get a limited number of skips per session and an ad break after every two counted plays. A play counts toward royalties when a track finishes or is listened to for at least 30 seconds.',
  functional: ['Add tracks and users (free or premium).', 'Create, share and edit playlists (owner and collaborators only).', 'Play a playlist; queue tracks to play next; end and skip tracks.', 'Repeat off/all/one and reproducible shuffle.', 'Enforce tier rules (skips, ads); count plays for royalties.'],
  nonFunctional: ['Tier rules replaceable without touching the player.', 'Shuffle reproducible for a given seed (testable).', 'Royalty counting consistent across end and skip.'],
  clarifying: [
    { question: 'Does repeat-one apply when the user skips?', assumption: 'No; skipping always moves on.' },
    { question: 'Free-tier skip limit per hour or per session?', assumption: 'Per play session (2 skips), to keep the model time-free.' },
    { question: 'Do edits to a playlist affect a session already playing it?', assumption: 'No; play takes a snapshot.' },
  ],
  entities: [
    { name: 'StreamingService', responsibility: 'Catalogue, users, playlists, players.' },
    { name: 'Track', responsibility: 'Id, title, artist, length.' },
    { name: 'User', responsibility: 'Name and tier.' },
    { name: 'Tier', responsibility: 'Skip and ad rules.' },
    { name: 'FreeTier', responsibility: '2 skips per session, ad every 2 counted plays.' },
    { name: 'PremiumTier', responsibility: 'No limits, no ads.' },
    { name: 'Playlist', responsibility: 'Ordered tracks, owner, collaborators.' },
    { name: 'Player', responsibility: 'Current track, order, queue, repeat, tier counters.' },
    { name: 'PlaybackOrder', responsibility: 'Arranges a context.' },
    { name: 'SequentialOrder', responsibility: 'Playlist order.' },
    { name: 'ShuffledOrder', responsibility: 'Seeded Fisher–Yates, current track first.' },
    { name: 'PlayCounter', responsibility: 'Royalty play counts.' },
  ],
  relationships: [
    { from: 'StreamingService', to: 'Track', kind: 'composition', multiplicity: '1 → 0..*', why: 'The catalogue.' },
    { from: 'StreamingService', to: 'User', kind: 'composition', multiplicity: '1 → 0..*', why: 'Registered listeners.' },
    { from: 'StreamingService', to: 'Playlist', kind: 'composition', multiplicity: '1 → 0..*', why: 'All playlists.' },
    { from: 'StreamingService', to: 'Player', kind: 'composition', multiplicity: '1 → 0..* (one per user)', why: 'Playback sessions.' },
    { from: 'StreamingService', to: 'PlayCounter', kind: 'composition', multiplicity: '1 → 1', why: 'Shared royalty counts.' },
    { from: 'User', to: 'Tier', kind: 'association', multiplicity: '0..* → 1', why: 'What the user is allowed.' },
    { from: 'Playlist', to: 'Track', kind: 'aggregation', multiplicity: '0..* → 0..*', why: 'Tracks exist outside playlists.' },
    { from: 'Playlist', to: 'User', kind: 'association', multiplicity: '0..* → 1 owner, 0..* collaborators', why: 'Who may edit.' },
    { from: 'Player', to: 'User', kind: 'association', multiplicity: '1 → 1', why: 'Whose session.' },
    { from: 'Player', to: 'PlaybackOrder', kind: 'dependency', multiplicity: '', why: 'Arranges the context on play and shuffle.' },
    { from: 'Player', to: 'PlayCounter', kind: 'association', multiplicity: '0..* → 1', why: 'Reports plays.' },
    { from: 'FreeTier', to: 'Tier', kind: 'realization', multiplicity: '', why: 'Ad-supported tier.' },
    { from: 'PremiumTier', to: 'Tier', kind: 'realization', multiplicity: '', why: 'Paid tier without ads.' },
    { from: 'SequentialOrder', to: 'PlaybackOrder', kind: 'realization', multiplicity: '', why: 'Default order.' },
    { from: 'ShuffledOrder', to: 'PlaybackOrder', kind: 'realization', multiplicity: '', why: 'Random but reproducible.' },
  ],
  model: {
    types: [
      t('svc', 'StreamingService', 'class', ['addTrack:catalogue', 'addUser:accounts', 'createPlaylist:playlists', 'share:playlists', 'add:playlists', 'player:playback', 'plays:royalties'], [['tracks', 'track'], ['users', 'user'], ['playlists', 'pl'], ['players', 'player'], ['counter', 'counter']]),
      t('track', 'Track', 'class', ['label:catalogue', 'length:catalogue']),
      t('user', 'User', 'class', ['describe:accounts'], [['tier', 'tier']]),
      t('tier', 'Tier', 'interface', ['name:tiers', 'skipsPerSession:tiers', 'adEvery:tiers']),
      t('free', 'FreeTier', 'class', ['skipsPerSession:tiers', 'adEvery:tiers'], [], ['tier']),
      t('prem', 'PremiumTier', 'class', ['skipsPerSession:tiers', 'adEvery:tiers'], [], ['tier']),
      t('pl', 'Playlist', 'class', ['canEdit:playlists', 'share:playlists', 'add:playlists'], [['owner', 'user'], ['tracks', 'track']]),
      t('player', 'Player', 'class', ['play:playback', 'enqueue:playback', 'end:playback', 'skip:playback', 'setRepeat:playback', 'shuffle:playback', '-advance:playback'], [['user', 'user'], ['queue', 'track'], ['counter', 'counter']]),
      t('ord', 'PlaybackOrder', 'interface', ['arrange:order']),
      t('seq', 'SequentialOrder', 'class', ['arrange:order'], [], ['ord']),
      t('shuf', 'ShuffledOrder', 'class', ['arrange:order'], [], ['ord']),
      t('counter', 'PlayCounter', 'class', ['record:royalties', 'report:royalties']),
    ],
  },
  patterns: [
    { name: 'Strategy', where: 'Tier (free / premium)', why: 'New tiers (family, student) change limits without touching the player.' },
    { name: 'Strategy', where: 'PlaybackOrder (sequential / shuffled)', why: 'Order is decided separately from playback.' },
    { name: 'Single next-track rule', where: 'Player.advance', why: 'Repeat, queue and context precedence lives in one place.' },
  ],
  simulate,
  code: [
    { src: '/** Fisher–Yates with a tiny seeded generator, so a given seed always gives the same order. */', what: 'Reproducible shuffle.', why: 'Tests and “resume shuffle” need the same order back.', how: 'The current track stays first; the rest is shuffled.' },
    { src: '/** Royalty rule: a play counts when the track ends or is listened to for at least 30 seconds. */', what: 'Counted plays.', why: 'Short skips should not earn royalties.', how: 'End passes null (always counts); skip passes seconds listened.' },
    { src: '// Playing takes a snapshot of the playlist; later edits apply to the next play.', what: 'Snapshot context.', why: 'A collaborator’s edit should not jump the current listener.', how: 'Copy the track list into the player’s order.' },
    { src: 'if (limit !== null && this.skipsUsed >= limit) return `refused: ${this.user.name} has no skips left (${this.user.tier.name()} tier: ${String(limit)} per session)`;', what: 'Tier skip limit.', why: 'The free tier’s main restriction.', how: 'null means unlimited.' },
    { src: '/** Next track: repeat-one (natural end only), then the user\'s queue, then the context, wrapping on repeat-all. */', what: 'Next-track precedence.', why: 'Most player bugs are precedence bugs.', how: 'One method used by both end and skip.' },
  ],
  sample: [...SETUP, { op: 'play', user: 'ana', playlist: 'Road' }, end('ana')],
  cases: [
    {
      name: 'queue plays next, repeat all wraps, plays counted',
      kind: 'example',
      input: [...SETUP, { op: 'play', user: 'ana', playlist: 'Road' }, { op: 'queue', user: 'ana', track: 't4' }, end('ana'), skip('ana', 10), { op: 'repeat', user: 'ana', mode: 'all' }, end('ana'), end('ana'), skip('ana', 45), { op: 'plays' }],
      expected: [
        ...SETUP_LINES,
        'ana: now playing t1 "Dawn" (Mira)',
        'ana queued t4 (1 in queue)',
        'ana: t1 played; now playing t4 "Echo" (Kofi)',
        'ana: skipped t4 after 10 s (not counted); now playing t2 "Tide" (Mira)',
        'ana: repeat all',
        'ana: t2 played; now playing t3 "Ember" (Kofi)',
        'ana: t3 played; now playing t1 "Dawn" (Mira)',
        'ana: skipped t1 after 45 s (counted); now playing t2 "Tide" (Mira)',
        'plays: t1 2, t2 1, t3 1, t4 0',
      ],
      why: 'The queued track plays before the playlist continues; a 10-second skip earns no royalty, a 45-second one does.',
    },
    {
      name: 'collaborator edit, seeded shuffle, repeat one, end of playlist',
      kind: 'edge',
      input: [
        ...SETUP,
        { op: 'share', owner: 'ana', playlist: 'Road', with: 'bo' },
        { op: 'add', user: 'bo', playlist: 'Road', track: 't4' },
        { op: 'play', user: 'ana', playlist: 'Road' },
        { op: 'shuffle', user: 'ana', seed: 2 },
        { op: 'repeat', user: 'ana', mode: 'one' },
        end('ana'),
        skip('ana', 5),
        { op: 'repeat', user: 'ana', mode: 'off' },
        end('ana'),
        end('ana'),
        end('ana'),
        end('ana'),
        { op: 'plays' },
      ],
      expected: [
        ...SETUP_LINES,
        'ana shared Road with bo',
        'bo added t4 to Road (4 tracks)',
        'ana: now playing t1 "Dawn" (Mira)',
        'ana: shuffle on (seed 2), up next t4, t3, t2',
        'ana: repeat one',
        'ana: t1 played; now playing t1 "Dawn" (Mira)',
        'ana: skipped t1 after 5 s (not counted); now playing t4 "Echo" (Kofi)',
        'ana: repeat off',
        'ana: t4 played; now playing t3 "Ember" (Kofi)',
        'ana: t3 played; now playing t2 "Tide" (Mira)',
        'ana: t2 played; end of Road',
        'refused: ana is not playing anything',
        'plays: t1 1, t2 1, t3 1, t4 1',
      ],
      why: 'Seed 2 gives the generator values 6 then 1: swap positions 2 and 0, then 1 with itself, so [t2, t3, t4] becomes [t4, t3, t2]. Repeat-one replays only on a natural end.',
    },
    {
      name: 'free tier: ads, skip limit, edit permission',
      kind: 'failure',
      input: [
        ...SETUP,
        { op: 'add', user: 'bo', playlist: 'Road', track: 't4' },
        { op: 'play', user: 'bo', playlist: 'Road' },
        { op: 'repeat', user: 'bo', mode: 'all' },
        end('bo'),
        end('bo'),
        skip('bo', 31),
        skip('bo', 2),
        skip('bo', 3),
        { op: 'queue', user: 'bo', track: 't4' },
        end('bo'),
        { op: 'plays' },
      ],
      expected: [
        ...SETUP_LINES,
        'refused: bo cannot edit Road',
        'bo: now playing t1 "Dawn" (Mira)',
        'bo: repeat all',
        'bo: t1 played; now playing t2 "Tide" (Mira)',
        'bo: t2 played; ad break; now playing t3 "Ember" (Kofi)',
        'bo: skipped t3 after 31 s (counted); now playing t1 "Dawn" (Mira)',
        'bo: skipped t1 after 2 s (not counted); now playing t2 "Tide" (Mira)',
        'refused: bo has no skips left (free tier: 2 per session)',
        'bo queued t4 (1 in queue)',
        'bo: t2 played; ad break; now playing t4 "Echo" (Kofi)',
        'plays: t1 1, t2 2, t3 1, t4 0',
      ],
      why: 'Ads follow every two counted plays (t1, t2, then t3 and t2 again); the uncounted 2-second skip does not move the ad counter.',
    },
  ],
  invalid: [
    { name: 'unknown track in a playlist', input: [{ op: 'user', name: 'ana', tier: 'premium' }, { op: 'playlist', user: 'ana', name: 'X', tracks: ['t9'] }], error: 'Unknown track', why: 'Playlists reference catalogue tracks.' },
    { name: 'listened longer than the track', input: [...SETUP, { op: 'play', user: 'ana', playlist: 'Road' }, skip('ana', 999)], error: 'Invalid listen time', why: 'Impossible progress.' },
    { name: 'play an unknown playlist', input: [...SETUP, { op: 'play', user: 'ana', playlist: 'Nope' }], error: 'Unknown playlist', why: 'No such playlist.' },
  ],
  edgeCases: ['Queue a track after the playlist ended (nothing playing).', 'Shuffle a one-track playlist.', 'Repeat-all with a queued track at the wrap point.', 'Exactly 30 seconds listened (counted).'],
  extensions: ['Offline downloads with licence expiry.', 'Radio / recommendations as another PlaybackOrder.', 'Cross-device handoff of the player state.', 'Royalty payout per artist from the counts.'],
  alternatives: [
    { name: 'Live playlist context (edits apply immediately)', tradeoff: 'Collaborative feel; the next track can change under the listener.' },
    { name: 'Math.random shuffle', tradeoff: 'Simpler; not reproducible or testable.' },
  ],
  tradeoffs: [
    { decision: 'Skip limit window', chose: 'Per session', gaveUp: 'Real per-hour limits (needs a clock).' },
    { decision: 'Play counting', chose: '30-second threshold', gaveUp: 'Percentage-based rules.' },
  ],
  hints: ['After a track ends, in what order do repeat-one, the queue and the playlist get a say?', 'How can shuffle be random yet testable?', 'Player with order/position/queue/repeat and one advance() method; tiers and playback order as strategies; a PlayCounter with the 30-second rule.'],
  rubric: [
    { dimension: 'Playback', weak: 'Linear only.', solid: 'Queue and repeat.', strong: 'Queue, repeat modes, seeded shuffle, one precedence rule.' },
    { dimension: 'Tiers', weak: 'None.', solid: 'If-statements on a flag.', strong: 'Tier strategy for skips and ads.' },
    { dimension: 'Royalties', weak: 'Every start counts.', solid: 'Completed plays.', strong: 'End or ≥30 s, consistent across paths.' },
    { dimension: 'Collaboration', weak: 'Anyone edits.', solid: 'Owner only.', strong: 'Owner + collaborators; snapshot context.' },
  ],
  requirementChanges: [
    { change: 'Family plan with shared skips.', impact: 'Limits across users.', response: 'A FamilyTier whose counters live in a shared plan object.' },
    { change: '“Smart shuffle” adds recommended tracks.', impact: 'Order source changes.', response: 'A new PlaybackOrder that interleaves recommendations.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Repeat one is on and the user queued t4. The current track ends. What plays?', options: ['The same track again', 't4', 'The next playlist track'], answer: 0, why: 'Repeat-one wins on a natural end.' },
    { competency: 'transfer', prompt: 'How would you add a podcast player that remembers the position in each episode?', answer: 'Another context type: the Player keeps a position per episode and PlaybackOrder returns episodes; tiers and counting rules stay as they are.', why: 'Strategies isolate what varies.' },
  ],
};
