// Planted bug: the voter is charged for downvoting questions too, not only answers.
// Stack Overflow (lld-35), v2: requirement change "Downvoting an answer costs the voter 1 point."
// StandardRules gains forVoter(post, dir); vote() applies the author's and the voter's deltas.
// Questions and answers share voting; a vote change applies (new - old) to the author's reputation.

class User {
  constructor(id) {
    this.id = id;
    this.rep = 1;
  }
  // Reputation never drops below 1.
  adjust(delta) {
    this.rep = Math.max(1, this.rep + delta);
  }
}

class Post {
  constructor(id, author) {
    this.id = id;
    this.author = author;
    this.votes = new Map();
  }
  score() {
    let s = 0;
    for (const v of this.votes.values()) s += v;
    return s;
  }
  upvoteWorth() {
    throw new Error('upvoteWorth is abstract');
  }
}

class Question extends Post {
  constructor(id, author, title, tags) {
    super(id, author);
    this.title = title;
    this.tags = tags;
    this.answers = [];
    this.accepted = null;
  }
  upvoteWorth() {
    return 5;
  }
}

class Answer extends Post {
  constructor(id, author, questionId) {
    super(id, author);
    this.questionId = questionId;
  }
  upvoteWorth() {
    return 10;
  }
}

class StandardRules {
  constructor() {
    this.accepted = 15;
    this.downvoteNeeds = 15;
  }
  forVote(post, dir) {
    return dir === 1 ? post.upvoteWorth() : dir === -1 ? -2 : 0;
  }
  // What a vote costs the voter: a downvote on an answer costs 1; nothing else costs anything.
  forVoter(post, dir) {
    return dir === -1 ? -1 : 0;
  }
}

class Forum {
  constructor(rules) {
    this.rules = rules;
    this.users = new Map();
    this.posts = new Map();
    this.questions = [];
  }

  join(id) {
    if (this.users.has(id)) throw new Error(`Duplicate user ${id}`);
    this.users.set(id, new User(id));
    return `${id} joined (1 rep)`;
  }

  ask(id, userId, title, tags) {
    if (tags.length === 0) throw new Error('A question needs at least one tag');
    const q = new Question(id, this.user(userId), title, tags);
    this.add(q);
    this.questions.push(q);
    return `${id} by ${userId}: ${title} [${tags.join(', ')}]`;
  }

  answer(id, questionId, userId) {
    const q = this.question(questionId);
    const a = new Answer(id, this.user(userId), questionId);
    this.add(a);
    q.answers.push(a);
    return `${id} on ${questionId} by ${userId}`;
  }

  vote(userId, postId, dir) {
    const voter = this.user(userId);
    const post = this.post(postId);
    if (post.author === voter) return 'refused: cannot vote on your own post';
    const old = post.votes.get(userId) ?? 0;
    if (old === dir) return dir === 0 ? `refused: ${userId} has no vote on ${postId}` : `refused: ${userId} already ${dir === 1 ? 'upvoted' : 'downvoted'} ${postId}`;
    if (dir === -1 && voter.rep < this.rules.downvoteNeeds) return `refused: downvoting needs ${this.rules.downvoteNeeds} reputation (${userId} has ${voter.rep})`;
    // Changing a vote undoes the old vote's effect and applies the new one.
    post.author.adjust(this.rules.forVote(post, dir) - this.rules.forVote(post, old));
    voter.adjust(this.rules.forVoter(post, dir) - this.rules.forVoter(post, old));
    if (dir === 0) post.votes.delete(userId);
    else post.votes.set(userId, dir);
    const verb = dir === 1 ? 'upvoted' : dir === -1 ? 'downvoted' : 'removed vote on';
    return `${userId} ${verb} ${postId} (score ${post.score()}); ${post.author.id} rep ${post.author.rep}`;
  }

  accept(questionId, answerId, userId) {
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
    const old = was === null || was.author === a.author ? '' : `, ${was.author.id} rep ${was.author.rep}`;
    return `${questionId} accepted ${answerId}${prev}; ${a.author.id} rep ${a.author.rep}${old}`;
  }

  search(tag) {
    const hits = this.questions.filter((q) => q.tags.includes(tag)).sort((a, b) => b.score() - a.score() || a.id.localeCompare(b.id));
    if (hits.length === 0) return `${tag}: no questions`;
    return `${tag}: ${hits.map((q) => `${q.id} (score ${q.score()}, ${q.answers.length} answer${q.answers.length === 1 ? '' : 's'})`).join(', ')}`;
  }

  reputation(userId) {
    return `${userId}: ${this.user(userId).rep}`;
  }

  add(p) {
    if (this.posts.has(p.id)) throw new Error(`Duplicate post ${p.id}`);
    this.posts.set(p.id, p);
  }
  user(id) {
    const u = this.users.get(id);
    if (u === undefined) throw new Error(`Unknown user ${id}`);
    return u;
  }
  post(id) {
    const p = this.posts.get(id);
    if (p === undefined) throw new Error(`Unknown post ${id}`);
    return p;
  }
  question(id) {
    const p = this.post(id);
    if (!(p instanceof Question)) throw new Error(`${id} is not a question`);
    return p;
  }
}

function simulate(script) {
  const f = new Forum(new StandardRules());
  return script.map((o) => {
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
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
