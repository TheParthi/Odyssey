// Planted bug: the close-friends audience lets every friend see the post, ignoring the author's close-friends list.
// Social Network like Facebook (lld-43): the reference design in plain JavaScript.
// v2: requirement change "Close friends" audience: a CloseFriendsAudience reads a per-author list; canSee is unchanged.
// Visibility is decided at read time: the author always sees, a block hides both ways, then the audience decides.

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

class User {
  constructor(name) {
    this.name = name;
    this.blocked = new Set();
    this.closeFriends = new Set();
  }
  block(other) {
    this.blocked.add(other);
  }
  blocks(other) {
    return this.blocked.has(other);
  }
}

class FriendGraph {
  constructor() {
    this.friends = new Map();
    this.pending = new Set();
  }
  add(user) {
    this.friends.set(user, new Set());
  }
  areFriends(a, b) {
    return this.friends.get(a)?.has(b) ?? false;
  }
  hasPending(from, to) {
    return this.pending.has(`${from}>${to}`);
  }
  request(from, to) {
    this.pending.add(`${from}>${to}`);
  }
  // Accepting consumes the request; friendship is stored in both directions.
  accept(user, from) {
    if (!this.pending.delete(`${from}>${user}`)) return false;
    this.friends.get(user)?.add(from);
    this.friends.get(from)?.add(user);
    return true;
  }
  remove(a, b) {
    this.pending.delete(`${a}>${b}`);
    this.pending.delete(`${b}>${a}`);
    const had = this.friends.get(a)?.delete(b) ?? false;
    this.friends.get(b)?.delete(a);
    return had;
  }
}

class PublicAudience {
  allows() {
    return true;
  }
  label() {
    return 'public';
  }
}

class FriendsAudience {
  allows(viewer, author, graph) {
    return graph.areFriends(viewer.name, author.name);
  }
  label() {
    return 'friends only';
  }
}

class CloseFriendsAudience {
  allows(viewer, author, graph) {
    return graph.areFriends(viewer.name, author.name);
  }
  label() {
    return 'close friends';
  }
}

class OnlyMeAudience {
  allows() {
    return false;
  }
  label() {
    return 'only me';
  }
}

class Comment {
  constructor(author, text) {
    this.author = author;
    this.text = text;
  }
  hiddenFrom(viewer) {
    return viewer.blocks(this.author.name) || this.author.blocks(viewer.name);
  }
}

class Post {
  constructor(id, seq, author, text, at, audience) {
    this.id = id;
    this.seq = seq;
    this.author = author;
    this.text = text;
    this.at = at;
    this.audience = audience;
    this.likes = new Set();
    this.comments = [];
  }
  like(user) {
    if (this.likes.has(user)) return null;
    this.likes.add(user);
    return this.likes.size;
  }
  addComment(c) {
    this.comments.push(c);
    return this.comments.length;
  }
  short(withAuthor) {
    return `${this.id}${withAuthor ? ` ${this.author.name}` : ''} "${this.text}"`;
  }
}

class ChronologicalFeed {
  rank(posts) {
    return [...posts].sort((a, b) => b.at - a.at || b.seq - a.seq);
  }
}

class SocialNetwork {
  constructor() {
    this.users = new Map();
    this.graph = new FriendGraph();
    this.posts = new Map();
    this.ranking = new ChronologicalFeed();
  }

  join(name) {
    if (this.users.has(name)) return `refused: ${name} already exists`;
    this.users.set(name, new User(name));
    this.graph.add(name);
    return `${name} joined`;
  }

  request(from, to) {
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

  accept(user, from) {
    this.user(user);
    this.user(from);
    return this.graph.accept(user, from) ? `${user} accepted ${from}; now friends` : `refused: no request from ${from} to ${user}`;
  }

  unfriend(user, other) {
    this.user(user);
    this.user(other);
    return this.graph.remove(user, other) ? `${user} and ${other} are no longer friends` : `refused: ${user} and ${other} are not friends`;
  }

  block(user, other) {
    const u = this.user(user);
    this.user(other);
    if (u.blocks(other)) return `refused: ${user} already blocked ${other}`;
    u.block(other);
    return `${user} blocked ${other}${this.graph.remove(user, other) ? '; friendship removed' : ''}`;
  }

  addCloseFriend(user, friend) {
    const u = this.user(user);
    this.user(friend);
    if (!this.graph.areFriends(user, friend)) return `refused: ${friend} is not a friend of ${user}`;
    u.closeFriends.add(friend);
    return `${user} added ${friend} to close friends`;
  }

  post(user, text, audience, at) {
    const u = this.user(user);
    if (!Number.isInteger(at) || at < 0) throw new Error('Invalid time');
    const policy = audience === 'public' ? new PublicAudience() : audience === 'friends' ? new FriendsAudience() : audience === 'close' ? new CloseFriendsAudience() : new OnlyMeAudience();
    const seq = this.posts.size + 1;
    const p = new Post(`p${seq}`, seq, u, text, at, policy);
    this.posts.set(p.id, p);
    return `${p.id} by ${user} (${policy.label()})`;
  }

  like(user, postId) {
    const u = this.user(user);
    const p = this.postById(postId);
    if (!this.canSee(u, p)) return `refused: ${user} cannot see ${postId}`;
    const n = p.like(user);
    return n === null ? `refused: ${user} already liked ${postId}` : `${user} liked ${postId} (${plural(n, 'like')})`;
  }

  comment(user, postId, text) {
    const u = this.user(user);
    const p = this.postById(postId);
    if (!this.canSee(u, p)) return `refused: ${user} cannot see ${postId}`;
    return `${user} commented on ${postId} (${plural(p.addComment(new Comment(u, text)), 'comment')})`;
  }

  comments(viewer, postId) {
    const v = this.user(viewer);
    const p = this.postById(postId);
    if (!this.canSee(v, p)) return `refused: ${viewer} cannot see ${postId}`;
    const shown = p.comments.filter((c) => !c.hiddenFrom(v));
    return `${postId} comments for ${viewer}: ${shown.length === 0 ? 'none' : shown.map((c) => `${c.author.name} "${c.text}"`).join(', ')}`;
  }

  profile(viewer, user) {
    const v = this.user(viewer);
    const u = this.user(user);
    const visible = this.ranking.rank([...this.posts.values()].filter((p) => p.author === u && this.canSee(v, p)));
    return `${user} as seen by ${viewer}: ${visible.length === 0 ? 'nothing visible' : visible.map((p) => p.short(false)).join(', ')}`;
  }

  feed(user, limit) {
    const v = this.user(user);
    if (!Number.isInteger(limit) || limit < 1) throw new Error('Invalid limit');
    const candidates = [...this.posts.values()].filter((p) => (p.author === v || this.graph.areFriends(user, p.author.name)) && this.canSee(v, p));
    const top = this.ranking.rank(candidates).slice(0, limit);
    return `feed for ${user}: ${top.length === 0 ? 'empty' : top.map((p) => p.short(true)).join(', ')}`;
  }

  canSee(viewer, p) {
    if (viewer === p.author) return true;
    if (viewer.blocks(p.author.name) || p.author.blocks(viewer.name)) return false;
    return p.audience.allows(viewer, p.author, this.graph);
  }

  user(name) {
    const u = this.users.get(name);
    if (u === undefined) throw new Error(`Unknown user ${name}`);
    return u;
  }

  postById(id) {
    const p = this.posts.get(id);
    if (p === undefined) throw new Error(`Unknown post ${id}`);
    return p;
  }
}

function simulate(script) {
  const n = new SocialNetwork();
  return script.map((o) => {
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
      case 'close':
        return n.addCloseFriend(o.user, o.friend);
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
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
