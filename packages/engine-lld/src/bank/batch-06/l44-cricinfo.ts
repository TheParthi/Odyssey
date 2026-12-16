import { lldCredit, t, type LldProblem } from '../types.js';

export type Extra = 'wide' | 'noball';
export type Dismissal = 'bowled' | 'caught' | 'runout';

export interface TeamSpec {
  readonly name: string;
  readonly players: ReadonlyArray<string>;
}

export type CricketOp =
  | { readonly op: 'start'; readonly home: TeamSpec; readonly away: TeamSpec; readonly overs: number }
  | { readonly op: 'bowler'; readonly name: string }
  | { readonly op: 'ball'; readonly runs: number; readonly extra?: Extra; readonly out?: Dismissal }
  | { readonly op: 'score' }
  | { readonly op: 'card'; readonly innings: number };

const oversText = (balls: number): string => (balls % 6 === 0 ? String(balls / 6) : `${String(Math.floor(balls / 6))}.${String(balls % 6)}`);
const runsText = (n: number): string => (n === 0 ? 'no run' : n === 1 ? '1 run' : n === 4 ? 'FOUR' : n === 6 ? 'SIX' : `${String(n)} runs`);

/** Value object: every scoring rule about a single delivery lives here. */
class Ball {
  constructor(readonly runs: number, readonly extra: Extra | null, readonly out: Dismissal | null) {}
  legal(): boolean {
    return this.extra === null;
  }
  total(): number {
    return this.runs + (this.extra === null ? 0 : 1);
  }
  batterRuns(): number {
    return this.extra === 'wide' ? 0 : this.runs;
  }
  faced(): boolean {
    return this.extra !== 'wide';
  }
  bowlerWicket(): boolean {
    return this.out === 'bowled' || this.out === 'caught';
  }
}

class Team {
  constructor(readonly name: string, readonly players: ReadonlyArray<string>) {}
  has(player: string): boolean {
    return this.players.includes(player);
  }
}

class Batter {
  runs = 0;
  balls = 0;
  out: Dismissal | null = null;
  constructor(readonly name: string) {}
  face(b: Ball): void {
    if (b.faced()) this.balls += 1;
    this.runs += b.batterRuns();
  }
  card(): string {
    return `${this.name} ${String(this.runs)}${this.out === null ? '*' : ''} (${String(this.balls)})`;
  }
}

class Bowler {
  private balls = 0;
  private runs = 0;
  private wickets = 0;
  constructor(readonly name: string) {}
  bowl(b: Ball): void {
    if (b.legal()) this.balls += 1;
    this.runs += b.total();
    if (b.bowlerWicket()) this.wickets += 1;
  }
  figures(): string {
    return `${this.name} ${oversText(this.balls)}-${String(this.runs)}-${String(this.wickets)}`;
  }
}

interface BallEvent {
  readonly label: string;
  readonly bowler: string;
  readonly batter: Batter;
  readonly ball: Ball;
}

/** Observers of each delivery; each returns its part of the line (or ''). */
interface BallListener {
  onBall(e: BallEvent): string;
}

class Commentary implements BallListener {
  onBall(e: BallEvent): string {
    const b = e.ball;
    const parts: string[] = [];
    if (b.extra === 'wide') parts.push(`wide +${String(b.total())}`);
    else {
      if (b.extra === 'noball') parts.push('no-ball +1');
      if (b.runs > 0 || (b.out === null && b.extra === null)) parts.push(runsText(b.runs));
    }
    if (b.out !== null) parts.push(`OUT ${b.out} (${e.batter.name} ${String(e.batter.runs)} off ${String(e.batter.balls)})`);
    return `${e.label} ${e.bowler} to ${e.batter.name}: ${parts.join(', ')}`;
  }
}

class PartnershipTracker implements BallListener {
  private runs = 0;
  onBall(e: BallEvent): string {
    this.runs += e.ball.total();
    if (e.ball.out === null) return '';
    const ended = this.runs;
    this.runs = 0;
    return `; partnership ${String(ended)}`;
  }
}

class Innings {
  private readonly batters: Batter[];
  private striker = 0;
  private nonStriker = 1;
  private readonly bowlers = new Map<string, Bowler>();
  private current: Bowler | null = null;
  private lastOver: string | null = null;
  private readonly listeners: BallListener[] = [new Commentary(), new PartnershipTracker()];
  legal = 0;
  runs = 0;
  wickets = 0;
  private extras = 0;

  constructor(readonly batting: Team, readonly bowling: Team, readonly maxOvers: number, readonly target: number | null) {
    this.batters = batting.players.slice(0, 2).map((p) => new Batter(p));
  }

  setBowler(name: string): string {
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
    return `${name} to bowl over ${String(Math.floor(this.legal / 6) + 1)}`;
  }

  deliver(ball: Ball): string {
    const bowler = this.current;
    if (bowler === null) return `refused: choose a bowler for over ${String(Math.floor(this.legal / 6) + 1)}`;
    if (ball.extra !== null && ball.out !== null && ball.out !== 'runout') return `refused: a ${ball.extra === 'wide' ? 'wide' : 'no-ball'} can only end in a run out`;
    const label = `${String(Math.floor(this.legal / 6))}.${String((this.legal % 6) + 1)}`;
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
      return `${line}; end of over ${String(this.legal / 6)}: ${this.score()}`;
    }
    return line;
  }

  done(): boolean {
    return this.wickets === this.batting.players.length - 1 || this.legal === this.maxOvers * 6 || (this.target !== null && this.runs >= this.target);
  }

  score(): string {
    return `${this.batting.name} ${String(this.runs)}/${String(this.wickets)} (${oversText(this.legal)} ov)`;
  }

  card(): string {
    return `${this.score()}: ${this.batters.map((b) => b.card()).join(', ')}, extras ${String(this.extras)} | ${[...this.bowlers.values()].map((b) => b.figures()).join(', ')}`;
  }

  private swap(): void {
    [this.striker, this.nonStriker] = [this.nonStriker, this.striker];
  }

  private at(i: number): Batter {
    const b = this.batters[i];
    if (b === undefined) throw new Error('No batter');
    return b;
  }
}

class Match {
  private readonly innings: Innings[] = [];
  private result: string | null = null;
  constructor(readonly home: Team, readonly away: Team, readonly overs: number) {
    if (!Number.isInteger(overs) || overs < 1 || overs > 50) throw new Error('Overs must be 1–50');
    if (home.players.length < 2 || away.players.length < 2) throw new Error('Each team needs at least two players');
    if (new Set([...home.players, ...away.players]).size !== home.players.length + away.players.length) throw new Error('Player names must be unique');
    this.innings.push(new Innings(home, away, overs, null));
  }

  describe(): string {
    return `${this.home.name} vs ${this.away.name}, ${String(this.overs)} over${this.overs === 1 ? '' : 's'} a side; ${this.home.name} bat first`;
  }

  bowler(name: string): string {
    if (this.result !== null) return 'refused: match over';
    return this.now().setBowler(name);
  }

  ball(b: Ball): string {
    if (this.result !== null) return 'refused: match over';
    const inn = this.now();
    const line = inn.deliver(b);
    if (line.startsWith('refused') || !inn.done()) return line;
    if (this.innings.length === 1) {
      const target = inn.runs + 1;
      this.innings.push(new Innings(this.away, this.home, this.overs, target));
      return `${line}; innings over: ${inn.score()}; ${this.away.name} need ${String(target)} from ${String(this.overs * 6)} balls`;
    }
    this.result = this.decide(inn);
    return `${line}; innings over: ${inn.score()}; ${this.result}`;
  }

  score(): string {
    const inn = this.now();
    const tail = this.result !== null ? ` — ${this.result}` : inn.target !== null ? `; need ${String(inn.target - inn.runs)} from ${String(this.overs * 6 - inn.legal)} balls` : '';
    return `${this.innings.map((i) => i.score()).join(' | ')}${tail}`;
  }

  card(n: number): string {
    const inn = this.innings[n - 1];
    if (inn === undefined) throw new Error(`No innings ${String(n)}`);
    return inn.card();
  }

  /** The chasing side wins by wickets in hand; the side batting first wins by the run margin. */
  private decide(chase: Innings): string {
    const target = chase.target ?? 0;
    if (chase.runs >= target) {
      const left = chase.batting.players.length - 1 - chase.wickets;
      return `${chase.batting.name} won by ${String(left)} wicket${left === 1 ? '' : 's'}`;
    }
    if (chase.runs === target - 1) return 'match tied';
    const margin = target - 1 - chase.runs;
    return `${chase.bowling.name} won by ${String(margin)} run${margin === 1 ? '' : 's'}`;
  }

  private now(): Innings {
    const inn = this.innings[this.innings.length - 1];
    if (inn === undefined) throw new Error('No innings');
    return inn;
  }
}

function simulate(ops: ReadonlyArray<CricketOp>): string[] {
  let m: Match | null = null;
  const need = (): Match => {
    if (m === null) throw new Error('Start a match first');
    return m;
  };
  return ops.map((o) => {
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
    }
  });
}

const source = { number: 44, title: 'CricInfo', level: 'Hard', origin: 'added-from-public-list' } as const;
const IND: TeamSpec = { name: 'IND', players: ['ana', 'bo', 'cy'] };
const AUS: TeamSpec = { name: 'AUS', players: ['xi', 'yu', 'zed'] };
const ball = (runs: number, extra?: Extra, out?: Dismissal): CricketOp => {
  if (extra !== undefined && out !== undefined) return { op: 'ball', runs, extra, out };
  if (extra !== undefined) return { op: 'ball', runs, extra };
  if (out !== undefined) return { op: 'ball', runs, out };
  return { op: 'ball', runs };
};

export const l44: LldProblem<ReadonlyArray<CricketOp>, string[]> = {
  id: 'lld-44',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — CricInfo', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/cricinfo.md' },
    { label: 'Grokking OOD (tssovi) — design CricInfo', url: 'https://github.com/tssovi/grokking-the-object-oriented-design-interview/blob/master/object-oriented-design-case-studies/design-cricinfo.md' },
  ]),
  statement:
    'Design the live-scoring core of a cricket site: a limited-overs match between two teams, scored ball by ball. Handle legal balls, wides and no-balls (one penalty run, not counted in the over), wickets (bowled, caught, run out), strike rotation on odd runs and at the end of each over, the rule that a bowler cannot bowl consecutive overs, innings ending on all out, overs or target reached, and the result. Produce commentary, partnerships and batting/bowling scorecards.',
  functional: ['Start a match with two teams and an overs limit.', 'Choose a bowler for each over (no consecutive overs).', 'Score each delivery with extras and dismissals, producing commentary.', 'End innings correctly and declare the result (by wickets, by runs, tie).', 'Show the live score and each innings’ scorecard.'],
  nonFunctional: ['Scoring rules in one place, not spread across views.', 'New views (graphs, win probability) can listen without touching scoring.', 'Every number on the scorecard reconciles with the total.'],
  clarifying: [
    { question: 'Who is out on a run out?', assumption: 'The striker (simplification); runs completed still count.' },
    { question: 'Are byes and leg-byes needed?', assumption: 'Not in this version; wides and no-balls only.' },
    { question: 'Can a batter be bowled off a no-ball?', assumption: 'No; only a run out can happen on a wide or no-ball.' },
  ],
  entities: [
    { name: 'Match', responsibility: 'Two innings, target and result.' },
    { name: 'Team', responsibility: 'Name and batting order.' },
    { name: 'Innings', responsibility: 'Score, strike, over and bowler state.' },
    { name: 'Ball', responsibility: 'Value object with all per-delivery rules.' },
    { name: 'Batter', responsibility: 'Runs, balls faced, dismissal.' },
    { name: 'Bowler', responsibility: 'Balls, runs conceded, wickets.' },
    { name: 'BallListener', responsibility: 'Reacts to each delivery.' },
    { name: 'Commentary', responsibility: 'Human-readable line per ball.' },
    { name: 'PartnershipTracker', responsibility: 'Runs since the last wicket.' },
  ],
  relationships: [
    { from: 'Match', to: 'Innings', kind: 'composition', multiplicity: '1 → 1..2', why: 'First innings, then the chase.' },
    { from: 'Match', to: 'Team', kind: 'aggregation', multiplicity: '1 → 2', why: 'Home and away sides.' },
    { from: 'Innings', to: 'Team', kind: 'association', multiplicity: '0..* → 2', why: 'Batting and fielding sides.' },
    { from: 'Innings', to: 'Batter', kind: 'composition', multiplicity: '1 → 2..11', why: 'Batters who came in.' },
    { from: 'Innings', to: 'Bowler', kind: 'composition', multiplicity: '1 → 0..*', why: 'Bowling figures this innings.' },
    { from: 'Innings', to: 'BallListener', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'Notified after each ball.' },
    { from: 'Innings', to: 'Ball', kind: 'dependency', multiplicity: '', why: 'Applies each delivery.' },
    { from: 'Commentary', to: 'BallListener', kind: 'realization', multiplicity: '', why: 'Text for each ball.' },
    { from: 'PartnershipTracker', to: 'BallListener', kind: 'realization', multiplicity: '', why: 'Runs between wickets.' },
  ],
  model: {
    types: [
      t('match', 'Match', 'class', ['bowler:play', 'ball:play', 'score:views', 'card:views', '-decide:result'], [['innings', 'inn'], ['home', 'team']]),
      t('team', 'Team', 'class', ['has:roster']),
      t('inn', 'Innings', 'class', ['setBowler:play', 'deliver:play', 'done:play', 'score:views', 'card:views', '-swap:strike'], [['batters', 'bat'], ['bowlers', 'bowl'], ['listeners', 'lis'], ['batting', 'team']]),
      t('ball', 'Ball', 'class', ['legal:rules', 'total:rules', 'batterRuns:rules', 'faced:rules', 'bowlerWicket:rules']),
      t('bat', 'Batter', 'class', ['face:stats', 'card:views']),
      t('bowl', 'Bowler', 'class', ['bowl:stats', 'figures:views']),
      t('lis', 'BallListener', 'interface', ['onBall:views']),
      t('comm', 'Commentary', 'class', ['onBall:views'], [], ['lis']),
      t('part', 'PartnershipTracker', 'class', ['onBall:views'], [], ['lis']),
    ],
  },
  patterns: [
    { name: 'Value object', where: 'Ball', why: 'Legal / total / batter runs / bowler wicket are decided once, so batting, bowling and team totals always agree.' },
    { name: 'Observer', where: 'BallListener (Commentary, PartnershipTracker)', why: 'New live views subscribe to deliveries without changing scoring.' },
    { name: 'State per innings', where: 'Innings', why: 'Strike, over and bowler rules reset cleanly for the chase.' },
  ],
  simulate,
  code: [
    { src: '/** Value object: every scoring rule about a single delivery lives here. */', what: 'Delivery rules in one class.', why: 'Wides and no-balls change several numbers at once.', how: 'Batter, bowler and innings all ask the Ball.' },
    { src: "if (this.lastOver === name) return `refused: ${name} bowled the last over`;", what: 'Consecutive-over rule.', why: 'A Law of cricket.', how: 'The innings remembers who bowled the previous over.' },
    { src: 'if (ball.extra !== null && ball.out !== null && ball.out !== \'runout\') return `refused: a ${ball.extra === \'wide\' ? \'wide\' : \'no-ball\'} can only end in a run out`;', what: 'Impossible dismissals.', why: 'Bowled off a no-ball is not out.', how: 'Refused before anything is recorded.' },
    { src: '// End of over: the batters stay where they are, so the other one faces the next over.', what: 'Strike at over end.', why: 'The bowling end changes, not the batters.', how: 'Swap after the odd-run swap.' },
    { src: '/** The chasing side wins by wickets in hand; the side batting first wins by the run margin. */', what: 'Result wording.', why: 'Cricket results are stated differently for each side.', how: 'Tie when the chase ends one short of the target.' },
  ],
  sample: [{ op: 'start', home: IND, away: AUS, overs: 1 }, { op: 'bowler', name: 'zed' }, ball(4)],
  cases: [
    {
      name: 'one-over match with extras, a wicket and a successful chase',
      kind: 'example',
      input: [
        { op: 'start', home: IND, away: AUS, overs: 1 },
        ball(1),
        { op: 'bowler', name: 'zed' },
        ball(1),
        ball(4),
        ball(0, 'wide'),
        ball(0, undefined, 'bowled'),
        ball(2, 'noball'),
        ball(6),
        ball(1),
        ball(0),
        { op: 'bowler', name: 'ana' },
        ball(6),
        ball(6),
        ball(1),
        ball(4),
        ball(1),
        { op: 'score' },
        { op: 'card', innings: 1 },
      ],
      expected: [
        'IND vs AUS, 1 over a side; IND bat first',
        'refused: choose a bowler for over 1',
        'zed to bowl over 1',
        '0.1 zed to ana: 1 run',
        '0.2 zed to bo: FOUR',
        '0.3 zed to bo: wide +1',
        '0.3 zed to bo: OUT bowled (bo 4 off 2); partnership 6',
        '0.4 zed to cy: no-ball +1, 2 runs',
        '0.4 zed to cy: SIX',
        '0.5 zed to cy: 1 run',
        '0.6 zed to ana: no run; innings over: IND 16/1 (1 ov); AUS need 17 from 6 balls',
        'ana to bowl over 1',
        '0.1 ana to xi: SIX',
        '0.2 ana to xi: SIX',
        '0.3 ana to xi: 1 run',
        '0.4 ana to yu: FOUR; innings over: AUS 17/0 (0.4 ov); AUS won by 2 wickets',
        'refused: match over',
        'IND 16/1 (1 ov) | AUS 17/0 (0.4 ov) — AUS won by 2 wickets',
        'IND 16/1 (1 ov): ana 1* (2), bo 4 (2), cy 9* (3), extras 2 | zed 1-16-1',
      ],
      why: 'The wide and no-ball do not advance the over; the batting card plus extras (1 + 4 + 9 + 2) equals 16.',
    },
    {
      name: 'consecutive-over rule, strike at over end, all out, tie',
      kind: 'edge',
      input: [
        { op: 'start', home: IND, away: AUS, overs: 2 },
        { op: 'bowler', name: 'zed' },
        ball(1),
        ball(0),
        ball(0),
        ball(0),
        ball(0),
        ball(1),
        { op: 'bowler', name: 'zed' },
        { op: 'bowler', name: 'yu' },
        ball(4),
        ball(0, undefined, 'caught'),
        ball(1, undefined, 'runout'),
        { op: 'bowler', name: 'ana' },
        ball(4),
        ball(3),
        ball(0, undefined, 'bowled'),
        ball(0, undefined, 'bowled'),
        { op: 'score' },
        { op: 'card', innings: 2 },
      ],
      expected: [
        'IND vs AUS, 2 overs a side; IND bat first',
        'zed to bowl over 1',
        '0.1 zed to ana: 1 run',
        '0.2 zed to bo: no run',
        '0.3 zed to bo: no run',
        '0.4 zed to bo: no run',
        '0.5 zed to bo: no run',
        '0.6 zed to bo: 1 run; end of over 1: IND 2/0 (1 ov)',
        'refused: zed bowled the last over',
        'yu to bowl over 2',
        '1.1 yu to bo: FOUR',
        '1.2 yu to bo: OUT caught (bo 5 off 7); partnership 6',
        '1.3 yu to cy: 1 run, OUT runout (cy 1 off 1); partnership 1; innings over: IND 7/2 (1.3 ov); AUS need 8 from 12 balls',
        'ana to bowl over 1',
        '0.1 ana to xi: FOUR',
        '0.2 ana to xi: 3 runs',
        '0.3 ana to yu: OUT bowled (yu 0 off 1); partnership 7',
        '0.4 ana to zed: OUT bowled (zed 0 off 1); partnership 0; innings over: AUS 7/2 (0.4 ov); match tied',
        'IND 7/2 (1.3 ov) | AUS 7/2 (0.4 ov) — match tied',
        'AUS 7/2 (0.4 ov): xi 7* (2), yu 0 (1), zed 0 (1), extras 0 | ana 0.4-7-2',
      ],
      why: 'bo’s single off the last ball plus the over-end swap leaves bo on strike for over 2; with three players two wickets is all out; the run out is not credited to the bowler.',
    },
    {
      name: 'mid-over change, impossible dismissals, run out off a no-ball',
      kind: 'failure',
      input: [
        { op: 'start', home: IND, away: AUS, overs: 1 },
        { op: 'bowler', name: 'zed' },
        { op: 'bowler', name: 'yu' },
        ball(0, 'noball', 'bowled'),
        ball(0, 'wide', 'caught'),
        ball(1, 'wide'),
        ball(0, 'noball', 'runout'),
        { op: 'score' },
        { op: 'card', innings: 1 },
      ],
      expected: [
        'IND vs AUS, 1 over a side; IND bat first',
        'zed to bowl over 1',
        'refused: zed is bowling this over',
        'refused: a no-ball can only end in a run out',
        'refused: a wide can only end in a run out',
        '0.1 zed to ana: wide +2',
        '0.1 zed to bo: no-ball +1, OUT runout (bo 0 off 1); partnership 3',
        'IND 3/1 (0 ov)',
        'IND 3/1 (0 ov): ana 0* (0), bo 0 (1), cy 0* (0), extras 3 | zed 0-3-0',
      ],
      why: 'Refused deliveries change nothing; the single run on the wide swaps strike; all three runs are extras and the run out is not the bowler’s wicket.',
    },
  ],
  invalid: [
    { name: 'bowler from the batting side', input: [{ op: 'start', home: IND, away: AUS, overs: 1 }, { op: 'bowler', name: 'ana' }], error: 'not in the fielding side', why: 'Only the fielding team bowls.' },
    { name: 'seven runs off a ball', input: [{ op: 'start', home: IND, away: AUS, overs: 1 }, { op: 'bowler', name: 'zed' }, ball(7)], error: 'Runs must be 0–6', why: 'Outside what this model scores.' },
    { name: 'same player in both teams', input: [{ op: 'start', home: IND, away: { name: 'AUS', players: ['ana', 'xi'] }, overs: 1 }], error: 'unique', why: 'Stats would merge.' },
  ],
  edgeCases: ['Target reached off a no-ball.', 'Last-ball wicket that also completes the overs.', 'Wide with runs (all extras, strike changes on odd).', 'Second innings scorecard before any ball.'],
  extensions: ['Byes, leg-byes and free hits.', 'Maximum overs per bowler.', 'Run rate, required rate and win-probability listeners.', 'Persisting balls as events to rebuild any scorecard (event sourcing).'],
  alternatives: [
    { name: 'Store only balls and derive everything (event sourcing)', tradeoff: 'Perfect audit trail and corrections; recomputation on every read unless cached.' },
    { name: 'Separate scorer service per view', tradeoff: 'Scales reads; risk of views disagreeing.' },
  ],
  tradeoffs: [
    { decision: 'Run-out batter', chose: 'Always the striker', gaveUp: 'Real-world choice of which end.' },
    { decision: 'Per-ball rules', chose: 'Ball value object', gaveUp: 'Slightly more indirection than inline ifs.' },
  ],
  hints: ['Which numbers change on a wide? On a no-ball?', 'When exactly does the strike change — and in what order with the over end?', 'Ball value object answering legal/total/batterRuns/faced/bowlerWicket; Innings with strike and over state; observers for commentary and partnerships; Match deciding the result.'],
  rubric: [
    { dimension: 'Rules', weak: 'Runs only.', solid: 'Overs and wickets.', strong: 'Extras, strike rotation, consecutive-over rule, impossible dismissals.' },
    { dimension: 'Consistency', weak: 'Totals drift.', solid: 'Team total correct.', strong: 'Batting + extras and bowling figures reconcile with the total.' },
    { dimension: 'Results', weak: 'Higher score wins.', solid: 'Target chase.', strong: 'By wickets, by runs, tie; innings end conditions.' },
    { dimension: 'Design', weak: 'One class.', solid: 'Innings split.', strong: 'Ball value object, Observer views, per-innings state.' },
  ],
  requirementChanges: [
    { change: 'Free hit after a no-ball.', impact: 'The next legal ball cannot be bowled/caught.', response: 'Innings remembers a free-hit flag; the dismissal check consults it.' },
    { change: 'Live win-probability graph.', impact: 'A new view.', response: 'Another BallListener; scoring untouched.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'After 0.4 a wide is bowled. What is the label of the next legal ball?', options: ['0.5', '0.6', '1.0'], answer: 0, why: 'Wides do not count as legal balls.' },
    { competency: 'applicative', prompt: 'Batter A takes 1 off the last ball of an over. Who faces the first ball of the next over?', answer: 'A: the single swaps them, then the end-of-over swap swaps them back.', why: 'Two swaps cancel.' },
  ],
};
