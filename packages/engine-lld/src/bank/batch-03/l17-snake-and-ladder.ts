import { lldCredit, t, type LldProblem } from '../types.js';

export type SnakeOp =
  | { readonly op: 'game'; readonly size: number; readonly snakes: Readonly<Record<string, number>>; readonly ladders: Readonly<Record<string, number>>; readonly players: ReadonlyArray<string> }
  | { readonly op: 'roll'; readonly value: number };

interface Dice {
  roll(): number;
}

/** Dice whose next value is set from outside: makes every game reproducible in tests. */
class ScriptedDice implements Dice {
  private next: number | null = null;
  set(value: number): void {
    if (!Number.isInteger(value) || value < 1 || value > 6) throw new Error('Dice shows 1 to 6');
    this.next = value;
  }
  roll(): number {
    if (this.next === null) throw new Error('No dice value loaded');
    const v = this.next;
    this.next = null;
    return v;
  }
}

abstract class Jump {
  constructor(readonly start: number, readonly end: number) {}
  abstract readonly kind: string;
}
class Snake extends Jump {
  readonly kind = 'snake';
}
class Ladder extends Jump {
  readonly kind = 'ladder';
}

class Board {
  private readonly jumps = new Map<number, Jump>();
  constructor(readonly size: number, jumps: ReadonlyArray<Jump>) {
    for (const j of jumps) {
      if (j instanceof Snake && j.end >= j.start) throw new Error(`Snake at ${String(j.start)} must go down`);
      if (j instanceof Ladder && j.end <= j.start) throw new Error(`Ladder at ${String(j.start)} must go up`);
      if (j.start <= 1 || j.start >= size || j.end < 1 || j.end > size) throw new Error(`Jump ${String(j.start)}→${String(j.end)} is off the board`);
      if (this.jumps.has(j.start)) throw new Error(`Two jumps start at ${String(j.start)}`);
      this.jumps.set(j.start, j);
    }
    // No chains: a jump may not end where another starts, so one move has at most one jump.
    for (const j of this.jumps.values()) if (this.jumps.has(j.end)) throw new Error(`A jump ends at ${String(j.end)}, where another starts`);
  }
  jumpAt(square: number): Jump | null {
    return this.jumps.get(square) ?? null;
  }
}

class Player {
  position = 0;
  constructor(readonly name: string) {}
}

class Game {
  private turnIndex = 0;
  private winner: Player | null = null;
  constructor(private readonly board: Board, private readonly players: ReadonlyArray<Player>, private readonly dice: Dice) {
    if (players.length < 2) throw new Error('At least two players');
  }
  playTurn(): string {
    if (this.winner !== null) return 'refused: game over';
    const p = this.players[this.turnIndex % this.players.length] as Player;
    this.turnIndex += 1;
    const rolled = this.dice.roll();
    const from = p.position;
    const target = from + rolled;
    // Exact finish: overshooting the last square wastes the turn.
    if (target > this.board.size) return `${p.name} rolls ${String(rolled)}: ${String(from)} stays (needs ${String(this.board.size - from)})`;
    p.position = target;
    let line = `${p.name} rolls ${String(rolled)}: ${String(from)}→${String(target)}`;
    const jump = this.board.jumpAt(target);
    if (jump !== null) {
      p.position = jump.end;
      line += `, ${jump.kind} to ${String(jump.end)}`;
    }
    if (p.position === this.board.size) {
      this.winner = p;
      line += ' and wins';
    }
    return line;
  }
}

function simulate(ops: ReadonlyArray<SnakeOp>): string[] {
  const dice = new ScriptedDice();
  let game: Game | null = null;
  return ops.map((o) => {
    if (o.op === 'game') {
      const jumps: Jump[] = [
        ...Object.entries(o.snakes).map(([s, e]) => new Snake(Number(s), e)),
        ...Object.entries(o.ladders).map(([s, e]) => new Ladder(Number(s), e)),
      ];
      game = new Game(new Board(o.size, jumps), o.players.map((n) => new Player(n)), dice);
      return `board ${String(o.size)}, ${String(o.players.length)} players`;
    }
    if (game === null) throw new Error('Start a game first');
    dice.set(o.value);
    return game.playTurn();
  });
}

const source = { number: 17, title: 'Snake and Ladder', level: 'Intermediate', origin: 'owner-brief' } as const;
const start: SnakeOp = { op: 'game', size: 30, snakes: { '17': 4, '27': 9 }, ladders: { '3': 22, '11': 26 }, players: ['ana', 'bo'] };
const r = (value: number): SnakeOp => ({ op: 'roll', value });
const opening = [start, r(3), r(5), r(5), r(6)];
const openingOut = ['board 30, 2 players', 'ana rolls 3: 0→3, ladder to 22', 'bo rolls 5: 0→5', 'ana rolls 5: 22→27, snake to 9', 'bo rolls 6: 5→11, ladder to 26'];

export const l17: LldProblem<ReadonlyArray<SnakeOp>, string[]> = {
  id: 'lld-17',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — Snake and Ladder', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/snake-and-ladder.md' },
    { label: 'techinterview.org — LLD snake and ladder game', url: 'https://www.techinterview.org/post/3233463735/lld-snake-and-ladder-game/' },
    { label: 'cses-analyses LLD notes — Snake and ladder', url: 'https://phuongdinh1411.github.io/cses-analyses/low_level_design/snake-and-ladder' },
  ]),
  statement:
    'Design a snakes-and-ladders game for two or more players on a numbered board. Players take turns rolling a die and moving forward; landing on a ladder’s foot climbs it, landing on a snake’s head slides down. A player must land exactly on the last square to win; a roll that would overshoot wastes the turn. The board is validated when it is created.',
  functional: ['Create a board of N squares with snakes and ladders.', 'Players move in turn by the dice value.', 'Apply a snake or ladder at the landing square.', 'Exact landing on the last square wins; then the game is over.'],
  nonFunctional: ['Dice injectable, so games are reproducible.', 'Invalid boards rejected at creation (no loops or chains).'],
  clarifying: [
    { question: 'Exact finish?', assumption: 'Yes; overshoot means no move.' },
    { question: 'Extra turn on six?', assumption: 'No (a requirement change).' },
    { question: 'Chains (ladder top on a snake head)?', assumption: 'Not allowed; rejected at creation.' },
  ],
  entities: [
    { name: 'Game', responsibility: 'Turn order, moves, winner.' },
    { name: 'Board', responsibility: 'Size and validated jumps; finds a jump at a square.' },
    { name: 'Jump', responsibility: 'Start and end squares.' },
    { name: 'Snake', responsibility: 'A jump that goes down.' },
    { name: 'Ladder', responsibility: 'A jump that goes up.' },
    { name: 'Player', responsibility: 'Name and position.' },
    { name: 'Dice', responsibility: 'Produces a value 1–6.' },
    { name: 'ScriptedDice', responsibility: 'A dice whose values are supplied (tests, replays).' },
  ],
  relationships: [
    { from: 'Game', to: 'Board', kind: 'association', multiplicity: '1 → 1', why: 'The game is played on one board.' },
    { from: 'Board', to: 'Jump', kind: 'composition', multiplicity: '1 → 0..*', why: 'Jumps are part of the board.' },
    { from: 'Snake', to: 'Jump', kind: 'inheritance', multiplicity: '', why: 'A snake is a downward jump.' },
    { from: 'Ladder', to: 'Jump', kind: 'inheritance', multiplicity: '', why: 'A ladder is an upward jump.' },
    { from: 'Game', to: 'Player', kind: 'aggregation', multiplicity: '1 → 2..*', why: 'Players take part in the game.' },
    { from: 'Game', to: 'Dice', kind: 'association', multiplicity: '1 → 1', why: 'Injected, so tests can control it.' },
    { from: 'ScriptedDice', to: 'Dice', kind: 'realization', multiplicity: '', why: 'A controllable dice for tests.' },
  ],
  model: {
    types: [
      t('game', 'Game', 'class', ['playTurn:play'], [['board', 'board'], ['players', 'player'], ['dice', 'dice']]),
      t('board', 'Board', 'class', ['jumpAt:board'], [['jumps', 'jump']]),
      t('jump', 'Jump', 'abstract', ['kind:board']),
      t('snake', 'Snake', 'class', ['kind:board'], [], ['jump']),
      t('ladder', 'Ladder', 'class', ['kind:board'], [], ['jump']),
      t('player', 'Player', 'class', ['position:play']),
      t('dice', 'Dice', 'interface', ['roll:chance']),
      t('scripted', 'ScriptedDice', 'class', ['set:chance', 'roll:chance'], [], ['dice']),
    ],
  },
  patterns: [
    { name: 'Dependency injection of randomness', where: 'Dice / ScriptedDice', why: 'The game never calls Math.random itself, so every scenario can be replayed and tested.' },
    { name: 'Validate at construction', where: 'Board constructor', why: 'An invalid board (loops, chains, off-board jumps) can never exist, so the game never has to defend against one.' },
  ],
  simulate,
  code: [
    { src: 'class ScriptedDice implements Dice {', what: 'A dice whose values are supplied from outside.', why: 'Random games cannot be tested; a scripted dice makes every case exact.', how: 'A RandomDice implementing the same interface would be used in play.' },
    { src: '// No chains: a jump may not end where another starts, so one move has at most one jump.', what: 'Board validation against chains.', why: 'Chains could loop forever (ladder to a snake back to the ladder).', how: 'Checked once when the board is built.' },
    { src: "const p = this.players[this.turnIndex % this.players.length] as Player;", what: 'Round-robin turns.', why: 'Simple and fair.', how: 'The index keeps growing; modulo picks the player.' },
    { src: '// Exact finish: overshooting the last square wastes the turn.', what: 'The exact-landing rule.', why: 'It is a stated rule and the main edge case.', how: 'The position is unchanged and the reason says what was needed.' },
    { src: 'const jump = this.board.jumpAt(target);', what: 'Apply at most one jump at the landing square.', why: 'Snakes and ladders act on landing, not on passing.', how: 'The board answers; the game moves the player.' },
  ],
  sample: opening,
  cases: [
    { name: 'ladders and snakes', kind: 'example', input: opening, expected: openingOut, why: 'Jumps apply on landing.' },
    { name: 'overshoot wastes the turn', kind: 'edge', input: [...opening, r(1), r(6), r(2)], expected: [...openingOut, 'ana rolls 1: 9→10', 'bo rolls 6: 26 stays (needs 4)', 'ana rolls 2: 10→12'], why: 'Exact finish rule; turns still alternate.' },
    { name: 'winning ends the game', kind: 'failure', input: [...opening, r(1), r(6), r(2), r(4), r(1)], expected: [...openingOut, 'ana rolls 1: 9→10', 'bo rolls 6: 26 stays (needs 4)', 'ana rolls 2: 10→12', 'bo rolls 4: 26→30 and wins', 'refused: game over'], why: 'No moves after a winner.' },
  ],
  invalid: [
    { name: 'snake going up', input: [{ op: 'game', size: 30, snakes: { '5': 9 }, ladders: {}, players: ['a', 'b'] }], error: 'must go down', why: 'A snake that climbs is a ladder.' },
    { name: 'chained jumps', input: [{ op: 'game', size: 30, snakes: { '20': 5 }, ladders: { '3': 20 }, players: ['a', 'b'] }], error: 'where another starts', why: 'Chains are forbidden.' },
    { name: 'dice out of range', input: [start, r(7)], error: 'Dice shows 1 to 6', why: 'A six-sided die.' },
  ],
  edgeCases: ['Landing exactly on the last square via a ladder.', 'Overshoot by one.', 'A snake at the second-to-last square.', 'Rolling after the game is over.'],
  extensions: ['Extra turn on a six; three sixes forfeit.', 'More than one die.', 'Saving and replaying games from the dice log.'],
  alternatives: [
    { name: 'One map from square to destination (no Snake/Ladder classes)', tradeoff: 'Smaller; loses the kind for messages and special rules (e.g. ladder bonuses).' },
    { name: 'Math.random inside the game', tradeoff: 'One less interface; untestable games.' },
  ],
  tradeoffs: [
    { decision: 'Chains', chose: 'Forbidden at creation', gaveUp: 'Boards with combo jumps.' },
    { decision: 'Randomness', chose: 'Injected dice', gaveUp: 'A slightly simpler constructor.' },
  ],
  hints: ['How would you test a game that depends on random dice?', 'Which board shapes should never be allowed?', 'Inject a Dice, validate the board once, move then apply at most one jump, enforce exact finish.'],
  rubric: [
    { dimension: 'Testability', weak: 'Random inside.', solid: 'Seeded random.', strong: 'Injected dice interface with a scripted implementation.' },
    { dimension: 'Validation', weak: 'None.', solid: 'Direction checks.', strong: 'Direction, bounds, duplicates and chains.' },
    { dimension: 'Rules', weak: 'Overshoot unhandled.', solid: 'Exact finish.', strong: 'Exact finish and game-over handling tested.' },
    { dimension: 'Model', weak: 'Arrays only.', solid: 'Board and players.', strong: 'Jumps with kinds, clear responsibilities.' },
  ],
  requirementChanges: [
    { change: 'A six gives another roll; three sixes in a row send you back to the start.', impact: 'Turn order depends on the roll.', response: 'Track consecutive sixes per player; playTurn does not advance turnIndex on a six (unless it is the third).' },
    { change: 'Boards with portals that move you to a random square.', impact: 'A new jump kind whose end is decided at landing.', response: 'Make Jump.end a method; a Portal subclass asks an injected random source.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Board 30. At 27 you roll 4. Where do you end?', options: ['31', '30', '27'], answer: 2, why: 'Overshoot keeps you in place.' },
    { competency: 'conceptual', prompt: 'Why is the dice an interface?', answer: 'So tests and replays can supply exact values while real play uses a random implementation; the game logic is the same either way.', why: 'Injecting non-determinism.' },
  ],
};
