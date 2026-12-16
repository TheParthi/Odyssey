// Planted bug: a wide on a free hit uses the free hit up, so the next legal ball can be bowled or caught.
// CricInfo (lld-44): the reference design in plain JavaScript.
// v2: requirement change "Free hit after a no-ball." Innings remembers a free-hit flag; the dismissal check consults it.
// Ball holds every scoring rule for one delivery; commentary and partnerships observe each ball.

const oversText = (balls) => (balls % 6 === 0 ? String(balls / 6) : `${Math.floor(balls / 6)}.${balls % 6}`);
const runsText = (n) => (n === 0 ? 'no run' : n === 1 ? '1 run' : n === 4 ? 'FOUR' : n === 6 ? 'SIX' : `${n} runs`);

class Ball {
  constructor(runs, extra, out) {
    this.runs = runs;
    this.extra = extra;
    this.out = out;
  }
  legal() {
    return this.extra === null;
  }
  total() {
    return this.runs + (this.extra === null ? 0 : 1);
  }
  batterRuns() {
    return this.extra === 'wide' ? 0 : this.runs;
  }
  faced() {
    return this.extra !== 'wide';
  }
  bowlerWicket() {
    return this.out === 'bowled' || this.out === 'caught';
  }
}

class Team {
  constructor(name, players) {
    this.name = name;
    this.players = players;
  }
  has(player) {
    return this.players.includes(player);
  }
}

class Batter {
  constructor(name) {
    this.name = name;
    this.runs = 0;
    this.balls = 0;
    this.out = null;
  }
  face(b) {
    if (b.faced()) this.balls += 1;
    this.runs += b.batterRuns();
  }
  card() {
    return `${this.name} ${this.runs}${this.out === null ? '*' : ''} (${this.balls})`;
  }
}

class Bowler {
  constructor(name) {
    this.name = name;
    this.balls = 0;
    this.runs = 0;
    this.wickets = 0;
  }
  bowl(b) {
    if (b.legal()) this.balls += 1;
    this.runs += b.total();
    if (b.bowlerWicket()) this.wickets += 1;
  }
  figures() {
    return `${this.name} ${oversText(this.balls)}-${this.runs}-${this.wickets}`;
  }
}

class Commentary {
  onBall(e) {
    const b = e.ball;
    const parts = [];
    if (b.extra === 'wide') parts.push(`wide +${b.total()}`);
    else {
      if (b.extra === 'noball') parts.push('no-ball +1');
      if (b.runs > 0 || (b.out === null && b.extra === null)) parts.push(runsText(b.runs));
    }
    if (b.out !== null) parts.push(`OUT ${b.out} (${e.batter.name} ${e.batter.runs} off ${e.batter.balls})`);
    return `${e.label} ${e.bowler} to ${e.batter.name}: ${parts.join(', ')}`;
  }
}

class PartnershipTracker {
  constructor() {
    this.runs = 0;
  }
  onBall(e) {
    this.runs += e.ball.total();
    if (e.ball.out === null) return '';
    const ended = this.runs;
    this.runs = 0;
    return `; partnership ${ended}`;
  }
}

class Innings {
  constructor(batting, bowling, maxOvers, target) {
    this.batting = batting;
    this.bowling = bowling;
    this.maxOvers = maxOvers;
    this.target = target;
    this.batters = batting.players.slice(0, 2).map((p) => new Batter(p));
    this.striker = 0;
    this.nonStriker = 1;
    this.bowlers = new Map();
    this.current = null;
    this.lastOver = null;
    this.listeners = [new Commentary(), new PartnershipTracker()];
    this.legal = 0;
    this.runs = 0;
    this.wickets = 0;
    this.extras = 0;
    this.freeHit = false;
  }

  setBowler(name) {
    if (!this.bowling.has(name)) throw new Error(`${name} is not in the fielding side`);
    if (this.current !== null) return `refused: ${this.current.name} is bowling this over`;
    // Laws of cricket: nobody bowls two overs in a row.
    if (this.lastOver === name) return `refused: ${name} bowled the last over`;
    let b = this.bowlers.get(name);
    if (b === undefined) {
      b = new Bowler(name);
      this.bowlers.set(name, b);
    }
    this.current = b;
    return `${name} to bowl over ${Math.floor(this.legal / 6) + 1}`;
  }

  deliver(ball) {
    const bowler = this.current;
    if (bowler === null) return `refused: choose a bowler for over ${Math.floor(this.legal / 6) + 1}`;
    if (ball.extra !== null && ball.out !== null && ball.out !== 'runout') return `refused: a ${ball.extra === 'wide' ? 'wide' : 'no-ball'} can only end in a run out`;
    if (this.freeHit && (ball.out === 'bowled' || ball.out === 'caught')) return `refused: free hit, the batter cannot be ${ball.out}`;
    // A no-ball makes the next delivery a free hit; a wide keeps it; a legal ball uses it up.
    if (ball.extra === 'noball') this.freeHit = true;
    else this.freeHit = false;
    const label = `${Math.floor(this.legal / 6)}.${(this.legal % 6) + 1}`;
    const batter = this.at(this.striker);
    batter.face(ball);
    bowler.bowl(ball);
    this.runs += ball.total();
    this.extras += ball.total() - ball.batterRuns();
    if (ball.legal()) this.legal += 1;
    if (ball.out !== null) {
      batter.out = ball.out;
      this.wickets += 1;
    }
    const line = this.listeners.map((l) => l.onBall({ label, bowler: bowler.name, batter, ball })).join('');
    if (this.done()) return line;
    if (ball.out !== null) {
      const next = this.batting.players[this.batters.length];
      if (next === undefined) throw new Error('No batter left');
      this.batters.push(new Batter(next));
      this.striker = this.batters.length - 1;
    }
    if (ball.runs % 2 === 1) this.swap();
    // End of over: the batters stay where they are, so the other one faces the next over.
    if (ball.legal() && this.legal % 6 === 0) {
      this.swap();
      this.lastOver = bowler.name;
      this.current = null;
      return `${line}; end of over ${this.legal / 6}: ${this.score()}`;
    }
    return line;
  }

  done() {
    return this.wickets === this.batting.players.length - 1 || this.legal === this.maxOvers * 6 || (this.target !== null && this.runs >= this.target);
  }

  score() {
    return `${this.batting.name} ${this.runs}/${this.wickets} (${oversText(this.legal)} ov)`;
  }

  card() {
    return `${this.score()}: ${this.batters.map((b) => b.card()).join(', ')}, extras ${this.extras} | ${[...this.bowlers.values()].map((b) => b.figures()).join(', ')}`;
  }

  swap() {
    [this.striker, this.nonStriker] = [this.nonStriker, this.striker];
  }

  at(i) {
    const b = this.batters[i];
    if (b === undefined) throw new Error('No batter');
    return b;
  }
}

class Match {
  constructor(home, away, overs) {
    this.home = home;
    this.away = away;
    this.overs = overs;
    this.innings = [];
    this.result = null;
    if (!Number.isInteger(overs) || overs < 1 || overs > 50) throw new Error('Overs must be 1–50');
    if (home.players.length < 2 || away.players.length < 2) throw new Error('Each team needs at least two players');
    if (new Set([...home.players, ...away.players]).size !== home.players.length + away.players.length) throw new Error('Player names must be unique');
    this.innings.push(new Innings(home, away, overs, null));
  }

  describe() {
    return `${this.home.name} vs ${this.away.name}, ${this.overs} over${this.overs === 1 ? '' : 's'} a side; ${this.home.name} bat first`;
  }

  bowler(name) {
    if (this.result !== null) return 'refused: match over';
    return this.now().setBowler(name);
  }

  ball(b) {
    if (this.result !== null) return 'refused: match over';
    const inn = this.now();
    const line = inn.deliver(b);
    if (line.startsWith('refused') || !inn.done()) return line;
    if (this.innings.length === 1) {
      const target = inn.runs + 1;
      this.innings.push(new Innings(this.away, this.home, this.overs, target));
      return `${line}; innings over: ${inn.score()}; ${this.away.name} need ${target} from ${this.overs * 6} balls`;
    }
    this.result = this.decide(inn);
    return `${line}; innings over: ${inn.score()}; ${this.result}`;
  }

  score() {
    const inn = this.now();
    const tail = this.result !== null ? ` — ${this.result}` : inn.target !== null ? `; need ${inn.target - inn.runs} from ${this.overs * 6 - inn.legal} balls` : '';
    return `${this.innings.map((i) => i.score()).join(' | ')}${tail}`;
  }

  card(n) {
    const inn = this.innings[n - 1];
    if (inn === undefined) throw new Error(`No innings ${n}`);
    return inn.card();
  }

  // The chasing side wins by wickets in hand; the side batting first wins by the run margin.
  decide(chase) {
    const target = chase.target ?? 0;
    if (chase.runs >= target) {
      const left = chase.batting.players.length - 1 - chase.wickets;
      return `${chase.batting.name} won by ${left} wicket${left === 1 ? '' : 's'}`;
    }
    if (chase.runs === target - 1) return 'match tied';
    const margin = target - 1 - chase.runs;
    return `${chase.bowling.name} won by ${margin} run${margin === 1 ? '' : 's'}`;
  }

  now() {
    const inn = this.innings[this.innings.length - 1];
    if (inn === undefined) throw new Error('No innings');
    return inn;
  }
}

function simulate(script) {
  let m = null;
  const need = () => {
    if (m === null) throw new Error('Start a match first');
    return m;
  };
  return script.map((o) => {
    switch (o.op) {
      case 'start':
        m = new Match(new Team(o.home.name, o.home.players), new Team(o.away.name, o.away.players), o.overs);
        return m.describe();
      case 'bowler':
        return need().bowler(o.name);
      case 'ball':
        if (!Number.isInteger(o.runs) || o.runs < 0 || o.runs > 6) throw new Error('Runs must be 0–6');
        return need().ball(new Ball(o.runs, o.extra ?? null, o.out ?? null));
      case 'score':
        return need().score();
      case 'card':
        return need().card(o.innings);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
