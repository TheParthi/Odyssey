import { lldCredit, t, type LldProblem } from '../types.js';

export interface PlayerSpec {
  readonly name: string;
  readonly mark: string;
  readonly bot: boolean;
}

export type GameOp =
  | { readonly op: 'start'; readonly n: number; readonly k: number; readonly players: ReadonlyArray<PlayerSpec> }
  | { readonly op: 'move'; readonly row: number; readonly col: number }
  | { readonly op: 'bot' }
  | { readonly op: 'undo' }
  | { readonly op: 'board' };

class Board {
  private readonly cells: (string | null)[][];
  constructor(readonly n: number) {
    this.cells = Array.from({ length: n }, () => Array.from({ length: n }, () => null));
  }
  at(r: number, c: number): string | null {
    return this.cells[r]?.[c] ?? null;
  }
  inside(r: number, c: number): boolean {
    return r >= 0 && c >= 0 && r < this.n && c < this.n;
  }
  set(r: number, c: number, mark: string | null): void {
    const row = this.cells[r];
    if (row !== undefined) row[c] = mark;
  }
  /** Only lines through the last move can have just become a win: check 4 directions from it. */
  wins(r: number, c: number, mark: string, k: number): boolean {
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]] as const) {
      let count = 1;
      for (const s of [1, -1]) {
        for (let i = 1; this.inside(r + s * dr * i, c + s * dc * i) && this.at(r + s * dr * i, c + s * dc * i) === mark; i += 1) count += 1;
      }
      if (count >= k) return true;
    }
    return false;
  }
  free(): Array<readonly [number, number]> {
    const out: Array<readonly [number, number]> = [];
    for (let r = 0; r < this.n; r += 1) for (let c = 0; c < this.n; c += 1) if (this.at(r, c) === null) out.push([r, c]);
    return out;
  }
  render(): string {
    return this.cells.map((row) => row.map((x) => x ?? '.').join('')).join('/');
  }
}

/** Command: a move knows how to undo itself. */
class Move {
  constructor(readonly player: Player, readonly row: number, readonly col: number) {}
  apply(b: Board): void {
    b.set(this.row, this.col, this.player.mark);
  }
  undo(b: Board): void {
    b.set(this.row, this.col, null);
  }
}

/** Chooses a cell for a computer player, with a short reason. */
interface MoveStrategy {
  choose(board: Board, me: Player, others: ReadonlyArray<Player>, k: number): readonly [number, number, string];
}

class RuleBot implements MoveStrategy {
  choose(board: Board, me: Player, others: ReadonlyArray<Player>, k: number): readonly [number, number, string] {
    const free = board.free();
    const tryMark = (mark: string): readonly [number, number] | undefined =>
      free.find(([r, c]) => {
        board.set(r, c, mark);
        const w = board.wins(r, c, mark, k);
        board.set(r, c, null);
        return w;
      });
    // Priority: win now, else stop an opponent winning next, else the centre, else the first free cell.
    const win = tryMark(me.mark);
    if (win !== undefined) return [win[0], win[1], 'win'];
    for (const o of others) {
      const block = tryMark(o.mark);
      if (block !== undefined) return [block[0], block[1], 'block'];
    }
    const mid = Math.floor(board.n / 2);
    if (board.at(mid, mid) === null) return [mid, mid, 'centre'];
    const first = free[0];
    if (first === undefined) throw new Error('No free cell');
    return [first[0], first[1], 'first free'];
  }
}

class Player {
  constructor(readonly name: string, readonly mark: string, readonly strategy: MoveStrategy | null) {}
}

class Game {
  private readonly board: Board;
  private readonly history: Move[] = [];
  private turn = 0;
  private result: string | null = null;
  constructor(n: number, readonly k: number, readonly players: ReadonlyArray<Player>) {
    if (!Number.isInteger(n) || n < 3 || !Number.isInteger(k) || k < 3 || k > n) throw new Error('Need n ≥ 3 and 3 ≤ k ≤ n');
    if (players.length < 2 || new Set(players.map((p) => p.mark)).size !== players.length) throw new Error('Need at least two players with different marks');
    this.board = new Board(n);
  }
  current(): Player {
    const p = this.players[this.turn % this.players.length];
    if (p === undefined) throw new Error('No players');
    return p;
  }
  describe(): string {
    return `${String(this.board.n)}×${String(this.board.n)}, ${String(this.k)} in a row: ${this.players.map((p) => `${p.name} (${p.mark})`).join(' vs ')}; ${this.current().name} to move`;
  }

  move(row: number, col: number): string {
    if (this.current().strategy !== null) return `refused: it is ${this.current().name}'s turn (a bot)`;
    return this.play(row, col, '');
  }

  bot(): string {
    const me = this.current();
    if (me.strategy === null) return `refused: ${me.name} is not a bot`;
    if (this.result !== null) return 'refused: game over';
    const [r, c, why] = me.strategy.choose(this.board, me, this.players.filter((p) => p !== me), this.k);
    return this.play(r, c, ` [${why}]`);
  }

  undo(): string {
    const last = this.history.pop();
    if (last === undefined) return 'refused: nothing to undo';
    last.undo(this.board);
    this.turn -= 1;
    this.result = null;
    return `undo ${last.player.name}'s ${last.player.mark} at (${String(last.row)},${String(last.col)}); ${this.current().name} to move`;
  }

  render(): string {
    return this.board.render();
  }

  private play(row: number, col: number, why: string): string {
    if (!this.board.inside(row, col)) throw new Error(`(${String(row)},${String(col)}) is off the board`);
    if (this.result !== null) return 'refused: game over';
    if (this.board.at(row, col) !== null) return `refused: (${String(row)},${String(col)}) is taken`;
    const p = this.current();
    const m = new Move(p, row, col);
    m.apply(this.board);
    this.history.push(m);
    this.turn += 1;
    const head = `${p.name} ${p.mark} at (${String(row)},${String(col)})${why}`;
    if (this.board.wins(row, col, p.mark, this.k)) this.result = `${p.name} wins`;
    else if (this.board.free().length === 0) this.result = 'draw';
    return `${head}; ${this.result ?? `${this.current().name} to move`}`;
  }
}

function simulate(ops: ReadonlyArray<GameOp>): string[] {
  let g: Game | null = null;
  const need = (): Game => {
    if (g === null) throw new Error('Start a game first');
    return g;
  };
  const bot = new RuleBot();
  return ops.map((o) => {
    switch (o.op) {
      case 'start':
        g = new Game(o.n, o.k, o.players.map((p) => new Player(p.name, p.mark, p.bot ? bot : null)));
        return g.describe();
      case 'move':
        return need().move(o.row, o.col);
      case 'bot':
        return need().bot();
      case 'undo':
        return need().undo();
      case 'board':
        return need().render();
    }
  });
}

const source = { number: 41, title: 'Tic Tac Toe Game', level: 'Medium', origin: 'added-from-public-list' } as const;
const human = (name: string, mark: string): PlayerSpec => ({ name, mark, bot: false });
const mv = (row: number, col: number): GameOp => ({ op: 'move', row, col });

export const l41: LldProblem<ReadonlyArray<GameOp>, string[]> = {
  id: 'lld-41',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — tic-tac-toe', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/tic-tac-toe.md' },
    { label: 'techinterview.org — LLD tic-tac-toe game', url: 'https://techinterview.org/lld-tic-tac-toe-game/' },
  ]),
  statement:
    'Design a generalised tic-tac-toe: an n×n board where k marks in a row (horizontally, vertically or diagonally) win, two or more players taking turns, a computer player that follows simple rules (win, block, centre, first free cell), detection of wins and draws after each move, and undo of any number of moves.',
  functional: ['Start an n×n game with k to win and named players (human or bot).', 'Play human moves; refuse taken cells and moves after the game ends.', 'Let bots choose moves and explain why.', 'Detect win and draw after every move.', 'Undo moves one at a time; show the board.'],
  nonFunctional: ['Win check is O(k) per move, not a full-board scan.', 'Bot rules replaceable.', 'Any number of undos.'],
  clarifying: [
    { question: 'Can k be smaller than n?', assumption: 'Yes (e.g. 4×4 with 3 to win).' },
    { question: 'Does undo after a win reopen the game?', assumption: 'Yes.' },
    { question: 'Which opponent does the bot block with several opponents?', assumption: 'The first one found in player order.' },
  ],
  entities: [
    { name: 'Game', responsibility: 'Turns, results, history; entry point.' },
    { name: 'Board', responsibility: 'Cells, placement, win check through a cell, free cells.' },
    { name: 'Player', responsibility: 'Name, mark, optional strategy.' },
    { name: 'Move', responsibility: 'Command that applies and undoes a placement.' },
    { name: 'MoveStrategy', responsibility: 'Chooses a cell for a bot.' },
    { name: 'RuleBot', responsibility: 'Win, block, centre, first free.' },
  ],
  relationships: [
    { from: 'Game', to: 'Board', kind: 'composition', multiplicity: '1 → 1', why: 'The playing surface.' },
    { from: 'Game', to: 'Player', kind: 'aggregation', multiplicity: '1 → 2..*', why: 'Turn order.' },
    { from: 'Game', to: 'Move', kind: 'composition', multiplicity: '1 → 0..* (history)', why: 'Enables undo.' },
    { from: 'Move', to: 'Player', kind: 'association', multiplicity: '0..* → 1', why: 'Who placed the mark.' },
    { from: 'Player', to: 'MoveStrategy', kind: 'association', multiplicity: '1 → 0..1', why: 'Bots have one; humans do not.' },
    { from: 'RuleBot', to: 'MoveStrategy', kind: 'realization', multiplicity: '', why: 'One bot behaviour.' },
  ],
  model: {
    types: [
      t('game', 'Game', 'class', ['move:play', 'bot:play', 'undo:play', 'render:play', '-play:play'], [['board', 'board'], ['players', 'player'], ['history', 'move']]),
      t('board', 'Board', 'class', ['set:grid', 'at:grid', 'wins:grid', 'free:grid', 'render:grid']),
      t('player', 'Player', 'class', ['constructor:identity'], [['strategy', 'strat']]),
      t('move', 'Move', 'class', ['apply:command', 'undo:command'], [['player', 'player']]),
      t('strat', 'MoveStrategy', 'interface', ['choose:ai']),
      t('rule', 'RuleBot', 'class', ['choose:ai'], [], ['strat']),
    ],
  },
  patterns: [
    { name: 'Command', where: 'Move.apply / Move.undo', why: 'A history of commands gives unlimited undo for free.' },
    { name: 'Strategy', where: 'MoveStrategy / RuleBot', why: 'Smarter bots (minimax) replace the rules without changing the game.' },
    { name: 'Local win check', where: 'Board.wins', why: 'Only lines through the last move can newly win.' },
  ],
  simulate,
  code: [
    { src: '/** Only lines through the last move can have just become a win: check 4 directions from it. */', what: 'O(k) win detection.', why: 'A full scan is O(n²) per move.', how: 'Count both ways along each direction.' },
    { src: '// Priority: win now, else stop an opponent winning next, else the centre, else the first free cell.', what: 'Rule order.', why: 'Winning beats blocking; blocking beats positioning.', how: 'Each rule tries cells with a temporary mark.' },
    { src: 'last.undo(this.board);', what: 'Undo via the command.', why: 'The board does not need to remember history.', how: 'Turn and result are rolled back too.' },
    { src: "if (this.board.at(row, col) !== null) return `refused: (${String(row)},${String(col)}) is taken`;", what: 'Occupied cell.', why: 'A business refusal; the turn stays.', how: 'Off-board moves are malformed input instead.' },
    { src: "else if (this.board.free().length === 0) this.result = 'draw';", what: 'Draw only after the win check.', why: 'The last cell can still win.', how: 'Full board and no winner.' },
  ],
  sample: [{ op: 'start', n: 3, k: 3, players: [human('ana', 'X'), human('bo', 'O')] }, mv(1, 1)],
  cases: [
    {
      name: 'human against the rule bot',
      kind: 'example',
      input: [{ op: 'start', n: 3, k: 3, players: [human('ana', 'X'), { name: 'bot', mark: 'O', bot: true }] }, mv(1, 1), { op: 'bot' }, mv(0, 2), { op: 'bot' }, mv(1, 0), { op: 'bot' }, { op: 'board' }],
      expected: [
        '3×3, 3 in a row: ana (X) vs bot (O); ana to move',
        'ana X at (1,1); bot to move',
        'bot O at (0,0) [first free]; ana to move',
        'ana X at (0,2); bot to move',
        'bot O at (2,0) [block]; ana to move',
        'ana X at (1,0); bot to move',
        'bot O at (1,2) [block]; ana to move',
        'O.X/XXO/O..',
      ],
      why: 'The centre is taken, so the bot takes the first free cell; then it blocks the diagonal and the middle row.',
    },
    {
      name: '4×4 with three to win, game over, undo reopens',
      kind: 'edge',
      input: [{ op: 'start', n: 4, k: 3, players: [human('ana', 'X'), human('bo', 'O')] }, mv(0, 0), mv(1, 0), mv(0, 1), mv(1, 1), mv(0, 2), mv(3, 3), { op: 'undo' }, mv(2, 2), { op: 'board' }],
      expected: [
        '4×4, 3 in a row: ana (X) vs bo (O); ana to move',
        'ana X at (0,0); bo to move',
        'bo O at (1,0); ana to move',
        'ana X at (0,1); bo to move',
        'bo O at (1,1); ana to move',
        'ana X at (0,2); ana wins',
        'refused: game over',
        "undo ana's X at (0,2); ana to move",
        'ana X at (2,2); bo to move',
        'XX../OO../..X./....',
      ],
      why: 'Three in a row is enough on a 4×4 board; undo removes the winning move and the turn returns to ana.',
    },
    {
      name: 'taken cell, draw, undo after the draw',
      kind: 'failure',
      input: [{ op: 'start', n: 3, k: 3, players: [human('ana', 'X'), human('bo', 'O')] }, mv(0, 0), mv(0, 0), mv(1, 1), mv(0, 1), mv(0, 2), mv(2, 0), mv(1, 0), mv(1, 2), mv(2, 1), mv(2, 2), { op: 'bot' }, { op: 'undo' }],
      expected: [
        '3×3, 3 in a row: ana (X) vs bo (O); ana to move',
        'ana X at (0,0); bo to move',
        'refused: (0,0) is taken',
        'bo O at (1,1); ana to move',
        'ana X at (0,1); bo to move',
        'bo O at (0,2); ana to move',
        'ana X at (2,0); bo to move',
        'bo O at (1,0); ana to move',
        'ana X at (1,2); bo to move',
        'bo O at (2,1); ana to move',
        'ana X at (2,2); draw',
        'refused: bo is not a bot',
        "undo ana's X at (2,2); ana to move",
      ],
      why: 'The refused move keeps bo’s turn order intact; the last cell fills the board with no line, so it is a draw.',
    },
  ],
  invalid: [
    { name: 'off the board', input: [{ op: 'start', n: 3, k: 3, players: [human('a', 'X'), human('b', 'O')] }, mv(3, 0)], error: 'off the board', why: 'Not a cell.' },
    { name: 'k larger than n', input: [{ op: 'start', n: 3, k: 4, players: [human('a', 'X'), human('b', 'O')] }], error: '3 ≤ k ≤ n', why: 'Nobody could ever win.' },
    { name: 'same mark twice', input: [{ op: 'start', n: 3, k: 3, players: [human('a', 'X'), human('b', 'X')] }], error: 'different marks', why: 'Wins would be ambiguous.' },
  ],
  edgeCases: ['A winning move that also fills the board (win, not draw).', 'Anti-diagonal wins.', 'Three players on a 5×5 board.', 'Undo with an empty history.'],
  extensions: ['Minimax (or alpha–beta) bot for perfect play on 3×3.', 'Online play with move validation on a server.', 'Replay a game from its move history.', 'Time limits per move.'],
  alternatives: [
    { name: 'Row/column/diagonal counters per player (O(1) win check)', tradeoff: 'Fastest for k = n; does not work directly when k < n.' },
    { name: 'Snapshot the board for undo (Memento)', tradeoff: 'Simple; copies the board every move.' },
  ],
  tradeoffs: [
    { decision: 'Win check', chose: 'Scan through the last move', gaveUp: 'O(1) counters (only valid for k = n).' },
    { decision: 'Undo', chose: 'Command history', gaveUp: 'Instant jumps to any past position.' },
  ],
  hints: ['After a move, which lines could possibly have become a win?', 'How would you support “undo” without copying the board each time?', 'A Board with a directional win check, Move commands in a history, players with an optional strategy, and a rule bot trying win/block with temporary marks.'],
  rubric: [
    { dimension: 'Generality', weak: 'Hard-coded 3×3.', solid: 'n×n.', strong: 'n×n with k to win and any number of players.' },
    { dimension: 'Efficiency', weak: 'Full scans.', solid: 'Row/col checks.', strong: 'Directional check through the last move.' },
    { dimension: 'Features', weak: 'Play only.', solid: 'Win/draw.', strong: 'Bot with reasons, unlimited undo.' },
    { dimension: 'Design', weak: 'One class.', solid: 'Board/Game split.', strong: 'Command for moves, Strategy for bots.' },
  ],
  requirementChanges: [
    { change: 'Gravity mode (pieces fall to the lowest free row).', impact: 'Move placement changes.', response: 'A placement rule mapping (col) to the lowest free row before the Move is created.' },
    { change: 'Unbeatable bot.', impact: 'New strategy.', response: 'A MinimaxBot implementing MoveStrategy.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: '3×3, bot is O. X holds (0,0) and (0,1); O holds (1,1) and (1,0). Bot to move — where?', options: ['(1,2) to win', '(0,2) to block', '(2,2)'], answer: 0, why: 'Winning comes before blocking.' },
    { competency: 'conceptual', prompt: 'Why can the win check look only at the last move?', answer: 'Before the move there was no win; only lines containing the new mark changed, so only they can now be complete.', why: 'Incremental check.' },
  ],
};
