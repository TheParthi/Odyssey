// Planted bug: each family member gets a fresh FamilyPlan, so the skips are not shared across the family.
// Music Streaming Service like Spotify (lld-47): the reference design in plain JavaScript.
// v2: requirement change "Family plan with shared skips." A FamilyTier whose skip counter lives in a shared FamilyPlan.
// Tiers decide skips and ads; a play counts when the track ends or after 30 seconds of listening.

const COUNTED_AFTER_SECS = 30;

class Track {
  constructor(id, title, artist, secs) {
    this.id = id;
    this.title = title;
    this.artist = artist;
    this.secs = secs;
  }
  label() {
    return `${this.id} "${this.title}" (${this.artist})`;
  }
  length() {
    return `${Math.floor(this.secs / 60)}:${String(this.secs % 60).padStart(2, '0')}`;
  }
}

class FreeTier {
  name() {
    return 'free';
  }
  skipsPerSession() {
    return 2;
  }
  adEvery() {
    return 2;
  }
}

class PremiumTier {
  name() {
    return 'premium';
  }
  skipsPerSession() {
    return null;
  }
  adEvery() {
    return null;
  }
}

class FamilyPlan {
  constructor(name) {
    this.name = name;
    this.skipsUsed = 0;
  }
  // The whole family shares one pool; starting a playlist does not refill it.
  takeSkip() {
    if (this.skipsUsed >= FamilyTier.SHARED_SKIPS) return false;
    this.skipsUsed += 1;
    return true;
  }
}

class FamilyTier {
  constructor(plan) {
    this.plan = plan;
  }
  name() {
    return `family ${this.plan.name}`;
  }
  skipsPerSession() {
    return null;
  }
  adEvery() {
    return null;
  }
}
FamilyTier.SHARED_SKIPS = 3;

class User {
  constructor(name, tier) {
    this.name = name;
    this.tier = tier;
  }
  describe() {
    return `${this.name} joined (${this.tier.name()})`;
  }
}

class Playlist {
  constructor(name, owner, tracks) {
    this.name = name;
    this.owner = owner;
    this.collaborators = new Set();
    this.tracks = [...tracks];
  }
  canEdit(u) {
    return u === this.owner || this.collaborators.has(u);
  }
  share(u) {
    this.collaborators.add(u);
  }
  add(t) {
    this.tracks.push(t);
    return this.tracks.length;
  }
}

class SequentialOrder {
  arrange(tracks) {
    return [...tracks];
  }
}

class ShuffledOrder {
  constructor(seed) {
    this.seed = seed;
  }
  // Fisher–Yates with a tiny seeded generator, so a given seed always gives the same order.
  arrange(tracks, first) {
    const rest = tracks.filter((x) => x !== first);
    for (let i = rest.length - 1; i >= 1; i -= 1) {
      this.seed = (this.seed * 7 + 3) % 11;
      const j = this.seed % (i + 1);
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    return [first, ...rest];
  }
}

class PlayCounter {
  constructor() {
    this.counts = new Map();
  }
  record(track, listened) {
    if (listened !== null && listened < COUNTED_AFTER_SECS) return false;
    this.counts.set(track, (this.counts.get(track) ?? 0) + 1);
    return true;
  }
  report(catalogue) {
    return `plays: ${catalogue.map((x) => `${x.id} ${this.counts.get(x) ?? 0}`).join(', ')}`;
  }
}

class Player {
  constructor(user, counter) {
    this.user = user;
    this.counter = counter;
    this.order = [];
    this.pos = 0;
    this.current = null;
    this.contextName = '';
    this.queue = [];
    this.repeat = 'off';
    this.skipsUsed = 0;
    this.sinceAd = 0;
  }

  play(p) {
    if (p.tracks.length === 0) return `refused: ${p.name} is empty`;
    // Playing takes a snapshot of the playlist; later edits apply to the next play.
    this.order = new SequentialOrder().arrange(p.tracks, p.tracks[0]);
    this.pos = 0;
    this.contextName = p.name;
    this.current = this.order[0] ?? null;
    this.skipsUsed = 0;
    return `${this.user.name}: now playing ${this.playing().label()}`;
  }

  enqueue(t) {
    this.queue.push(t);
    return `${this.user.name} queued ${t.id} (${this.queue.length} in queue)`;
  }

  end() {
    const cur = this.current;
    if (cur === null) return `refused: ${this.user.name} is not playing anything`;
    const counted = this.counter.record(cur, null);
    return `${this.user.name}: ${cur.id} played${this.advance(true, counted)}`;
  }

  skip(listened) {
    const cur = this.current;
    if (cur === null) return `refused: ${this.user.name} is not playing anything`;
    if (!Number.isInteger(listened) || listened < 0 || listened > cur.secs) throw new Error('Invalid listen time');
    const plan = this.user.tier.plan;
    if (plan !== undefined && !plan.takeSkip()) return `refused: ${this.user.name} has no skips left (family ${plan.name}: ${FamilyTier.SHARED_SKIPS} shared)`;
    const limit = this.user.tier.skipsPerSession();
    if (limit !== null && this.skipsUsed >= limit) return `refused: ${this.user.name} has no skips left (${this.user.tier.name()} tier: ${limit} per session)`;
    this.skipsUsed += 1;
    const counted = this.counter.record(cur, listened);
    return `${this.user.name}: skipped ${cur.id} after ${listened} s (${counted ? 'counted' : 'not counted'})${this.advance(false, counted)}`;
  }

  setRepeat(mode) {
    this.repeat = mode;
    return `${this.user.name}: repeat ${mode}`;
  }

  shuffle(seed) {
    const cur = this.current;
    if (cur === null) return `refused: ${this.user.name} is not playing anything`;
    this.order = new ShuffledOrder(seed).arrange(this.order, cur);
    this.pos = 0;
    return `${this.user.name}: shuffle on (seed ${seed}), up next ${this.order.slice(1).map((x) => x.id).join(', ')}`;
  }

  // Next track: repeat-one (natural end only), then the user's queue, then the context, wrapping on repeat-all.
  advance(natural, counted) {
    let next = null;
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

  playing() {
    if (this.current === null) throw new Error('Nothing playing');
    return this.current;
  }
}

class StreamingService {
  constructor() {
    this.tracks = new Map();
    this.users = new Map();
    this.plans = new Map();
    this.playlists = new Map();
    this.players = new Map();
    this.counter = new PlayCounter();
  }

  addTrack(id, title, artist, secs) {
    if (!Number.isInteger(secs) || secs < 1) throw new Error('Track length must be positive');
    const tr = new Track(id, title, artist, secs);
    this.tracks.set(id, tr);
    return `track ${id} "${title}" by ${artist} (${tr.length()})`;
  }

  addUser(name, tier, plan) {
    let t;
    if (tier === 'family') {
      if (plan === undefined) throw new Error('A family user needs a plan');
      this.plans.set(plan, new FamilyPlan(plan));
      t = new FamilyTier(this.plans.get(plan));
    } else t = tier === 'free' ? new FreeTier() : new PremiumTier();
    const u = new User(name, t);
    this.users.set(name, u);
    return u.describe();
  }

  createPlaylist(user, name, ids) {
    const u = this.user(user);
    if (this.playlists.has(name)) return `refused: playlist ${name} exists`;
    this.playlists.set(name, new Playlist(name, u, ids.map((id) => this.track(id))));
    return `${user} created ${name} (${ids.length} tracks)`;
  }

  share(owner, name, other) {
    const o = this.user(owner);
    const p = this.playlist(name);
    if (p.owner !== o) return `refused: only ${p.owner.name} can share ${name}`;
    p.share(this.user(other));
    return `${owner} shared ${name} with ${other}`;
  }

  add(user, name, trackId) {
    const u = this.user(user);
    const p = this.playlist(name);
    const tr = this.track(trackId);
    if (!p.canEdit(u)) return `refused: ${user} cannot edit ${name}`;
    return `${user} added ${trackId} to ${name} (${p.add(tr)} tracks)`;
  }

  player(user) {
    const u = this.user(user);
    let p = this.players.get(u);
    if (p === undefined) {
      p = new Player(u, this.counter);
      this.players.set(u, p);
    }
    return p;
  }

  playlist(name) {
    const p = this.playlists.get(name);
    if (p === undefined) throw new Error(`Unknown playlist ${name}`);
    return p;
  }

  track(id) {
    const tr = this.tracks.get(id);
    if (tr === undefined) throw new Error(`Unknown track ${id}`);
    return tr;
  }

  plays() {
    return this.counter.report([...this.tracks.values()]);
  }

  user(name) {
    const u = this.users.get(name);
    if (u === undefined) throw new Error(`Unknown user ${name}`);
    return u;
  }
}

function simulate(script) {
  const s = new StreamingService();
  return script.map((o) => {
    switch (o.op) {
      case 'track':
        return s.addTrack(o.id, o.title, o.artist, o.secs);
      case 'user':
        return s.addUser(o.name, o.tier, o.plan);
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
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
