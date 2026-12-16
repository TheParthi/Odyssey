import { lldCredit, t, type LldProblem } from '../types.js';

type Color = 'white' | 'black';

export type ChessOp =
  | { readonly op: 'setup'; readonly pieces: Readonly<Record<string, string>>; readonly turn: Color }
  | { readonly op: 'move'; readonly from: string; readonly to: string };

type Square = readonly [number, number];

function parseSquare(s: string): Square {
  const m = /^([a-h])([1-8])$/.exec(s);
  if (m === null) throw new Error(`Bad square "${s}"`);
  return [(m[1] ?? 'a').charCodeAt(0) - 97, Number(m[2]) - 1];
}
const name = ([x, y]: Square): string => `${String.fromCharCode(97 + x)}${String(y + 1)}`;

abstract class Piece {
  constructor(readonly color: Color) {}
  abstract readonly letter: string;
  abstract readonly title: string;
  /** Can this piece move from → to by its own movement rules (ignoring check)? */
  abstract canMove(board: Board, from: Square, to: Square): boolean;
}

class Rook extends Piece {
  readonly letter = 'R';
  readonly title = 'rook';
  canMove(b: Board, f: Square, to: Square): boolean {
    return (f[0] === to[0] || f[1] === to[1]) && b.pathClear(f, to);
  }
}
class Bishop extends Piece {
  readonly letter = 'B';
  readonly title = 'bishop';
  canMove(b: Board, f: Square, to: Square): boolean {
    return Math.abs(to[0] - f[0]) === Math.abs(to[1] - f[1]) && b.pathClear(f, to);
  }
}
class Queen extends Piece {
  readonly letter = 'Q';
  readonly title = 'queen';
  canMove(b: Board, f: Square, to: Square): boolean {
    const straight = f[0] === to[0] || f[1] === to[1];
    const diagonal = Math.abs(to[0] - f[0]) === Math.abs(to[1] - f[1]);
    return (straight || diagonal) && b.pathClear(f, to);
  }
}
class Knight extends Piece {
  readonly letter = 'N';
  readonly title = 'knight';
  canMove(_b: Board, f: Square, to: Square): boolean {
    const dx = Math.abs(to[0] - f[0]);
    const dy = Math.abs(to[1] - f[1]);
    return (dx === 1 && dy === 2) || (dx === 2 && dy === 1);
  }
}
class King extends Piece {
  readonly letter = 'K';
  readonly title = 'king';
  canMove(_b: Board, f: Square, to: Square): boolean {
    return Math.max(Math.abs(to[0] - f[0]), Math.abs(to[1] - f[1])) === 1;
  }
}
class Pawn extends Piece {
  readonly letter = '';
  readonly title = 'pawn';
  canMove(b: Board, f: Square, to: Square): boolean {
    const dir = this.color === 'white' ? 1 : -1;
    const start = this.color === 'white' ? 1 : 6;
    const dx = to[0] - f[0];
    const dy = to[1] - f[1];
    const target = b.at(to);
    // Straight moves need empty squares; diagonal moves need an enemy to capture.
    if (dx === 0 && dy === dir) return target === null;
    if (dx === 0 && dy === 2 * dir && f[1] === start) return target === null && b.at([f[0], f[1] + dir]) === null;
    return Math.abs(dx) === 1 && dy === dir && target !== null && target.color !== this.color;
  }
}

const MAKERS: Readonly<Record<string, (c: Color) => Piece>> = {
  k: (c) => new King(c),
  q: (c) => new Queen(c),
  r: (c) => new Rook(c),
  b: (c) => new Bishop(c),
  n: (c) => new Knight(c),
  p: (c) => new Pawn(c),
};

class Board {
  private readonly squares = new Map<string, Piece>();
  at(s: Square): Piece | null {
    return this.squares.get(name(s)) ?? null;
  }
  put(s: Square, p: Piece | null): void {
    if (p === null) this.squares.delete(name(s));
    else this.squares.set(name(s), p);
  }
  /** Every square strictly between from and to (on a line) is empty. */
  pathClear(f: Square, to: Square): boolean {
    const sx = Math.sign(to[0] - f[0]);
    const sy = Math.sign(to[1] - f[1]);
    for (let x = f[0] + sx, y = f[1] + sy; x !== to[0] || y !== to[1]; x += sx, y += sy) if (this.at([x, y]) !== null) return false;
    return true;
  }
  pieces(color: Color): Array<[Square, Piece]> {
    return [...this.squares].filter(([, p]) => p.color === color).map(([s, p]) => [parseSquare(s), p]);
  }
  attacked(s: Square, by: Color): boolean {
    return this.pieces(by).some(([from, p]) => p.canMove(this, from, s));
  }
  kingOf(color: Color): Square {
    const k = this.pieces(color).find(([, p]) => p instanceof King);
    if (k === undefined) throw new Error(`No ${color} king`);
    return k[0];
  }
}

const other = (c: Color): Color => (c === 'white' ? 'black' : 'white');

class Game {
  over = false;
  constructor(readonly board: Board, public turn: Color) {}

  static standard(): Game {
    const b = new Board();
    const back = 'rnbqkbnr';
    for (let x = 0; x < 8; x++) {
      const kind = back[x] ?? 'r';
      b.put([x, 0], MAKERS[kind]?.('white') ?? null);
      b.put([x, 1], new Pawn('white'));
      b.put([x, 6], new Pawn('black'));
      b.put([x, 7], MAKERS[kind]?.('black') ?? null);
    }
    return new Game(b, 'white');
  }

  /** Why a move is not allowed, or null if it is legal. The same check generates moves for mate detection. */
  problem(f: Square, to: Square): string | null {
    const piece = this.board.at(f);
    if (piece === null) return `no piece on ${name(f)}`;
    if (piece.color !== this.turn) return `it is ${this.turn}'s turn`;
    const target = this.board.at(to);
    if (target !== null && target.color === piece.color) return `${name(to)} holds your own piece`;
    if (!piece.canMove(this.board, f, to)) return `illegal move for ${piece.title}`;
    // Try the move, look for check on our own king, then undo it.
    this.board.put(to, piece);
    this.board.put(f, null);
    const exposed = this.board.attacked(this.board.kingOf(piece.color), other(piece.color));
    this.board.put(f, piece);
    this.board.put(to, target);
    return exposed ? 'king would be in check' : null;
  }

  hasLegalMove(): boolean {
    for (const [from] of this.board.pieces(this.turn))
      for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if (this.problem(from, [x, y]) === null) return true;
    return false;
  }

  move(fromName: string, toName: string): string {
    const f = parseSquare(fromName);
    const to = parseSquare(toName);
    if (this.over) return 'refused: game over';
    const why = this.problem(f, to);
    if (why !== null) return `refused: ${why}`;
    const piece = this.board.at(f) as Piece;
    const capture = this.board.at(to) !== null;
    const promotes = piece instanceof Pawn && (to[1] === 7 || to[1] === 0);
    this.board.put(to, promotes ? new Queen(piece.color) : piece);
    this.board.put(f, null);
    const mover = this.turn;
    this.turn = other(mover);
    const check = this.board.attacked(this.board.kingOf(this.turn), mover);
    const canMove = this.hasLegalMove();
    let status = '';
    if (!canMove) {
      this.over = true;
      status = check ? ' checkmate' : ' stalemate';
    } else if (check) status = ' check';
    return `${mover} ${piece.letter}${fromName}${capture ? 'x' : '-'}${toName}${promotes ? '=Q' : ''}${status}`;
  }
}

function setup(pieces: Readonly<Record<string, string>>, turn: Color): Game {
  const b = new Board();
  for (const [sq, code] of Object.entries(pieces)) {
    const make = MAKERS[code.toLowerCase()];
    if (make === undefined) throw new Error(`Unknown piece "${code}"`);
    b.put(parseSquare(sq), make(code === code.toUpperCase() ? 'white' : 'black'));
  }
  for (const c of ['white', 'black'] as const) if (b.pieces(c).filter(([, p]) => p instanceof King).length !== 1) throw new Error(`Position needs one ${c} king`);
  return new Game(b, turn);
}

function simulate(ops: ReadonlyArray<ChessOp>): string[] {
  let game = Game.standard();
  return ops.map((o) => {
    if (o.op === 'setup') {
      game = setup(o.pieces, o.turn);
      return `position set, ${o.turn} to move`;
    }
    return game.move(o.from, o.to);
  });
}

const source = { number: 16, title: 'Chess', level: 'Intermediate', origin: 'owner-brief' } as const;
const mv = (from: string, to: string): ChessOp => ({ op: 'move', from, to });

export const l16: LldProblem<ReadonlyArray<ChessOp>, string[]> = {
  id: 'lld-16',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — Chess Game', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/chess-game.md' },
    { label: 'Grokking OOD (tssovi) — Design chess', url: 'https://github.com/tssovi/grokking-the-object-oriented-design-interview/blob/master/object-oriented-design-case-studies/design-chess.md' },
    { label: 'GeeksforGeeks — Design a chess game', url: 'https://www.geeksforgeeks.org/design-a-chess-game/amp/' },
  ]),
  statement:
    'Design a two-player chess game engine that enforces the rules: each piece’s movement, blocked paths, captures, turn order, pawn double steps and promotion to a queen, and that a move may never leave the mover’s own king in check. After each move it reports check, checkmate or stalemate. (Castling and en passant are left as requirement changes.)',
  functional: ['Start from the standard position or a given one.', 'Validate moves per piece, including blocked paths and captures.', 'Refuse moves that leave your own king in check.', 'Report check, checkmate and stalemate; refuse moves after the game ends.'],
  nonFunctional: ['Adding a piece type (variants) means adding a class, not editing a switch.', 'One legality check used both for validating moves and for detecting mate.'],
  clarifying: [
    { question: 'Castling, en passant?', assumption: 'Not in this version.' },
    { question: 'Promotion choice?', assumption: 'Always a queen.' },
    { question: 'Draw rules (repetition, 50 moves)?', assumption: 'Only stalemate.' },
  ],
  entities: [
    { name: 'Game', responsibility: 'Turn, legality (including self-check), status after each move.' },
    { name: 'Board', responsibility: 'Squares, path checks, attack detection, king lookup.' },
    { name: 'Piece', responsibility: 'Colour and its own movement rule.' },
    { name: 'King', responsibility: 'One square in any direction.' },
    { name: 'Queen', responsibility: 'Any straight or diagonal line, unblocked.' },
    { name: 'Rook', responsibility: 'Straight lines, unblocked.' },
    { name: 'Bishop', responsibility: 'Diagonals, unblocked.' },
    { name: 'Knight', responsibility: 'L-shaped jumps.' },
    { name: 'Pawn', responsibility: 'Forward moves to empty squares, diagonal captures, double first step.' },
  ],
  relationships: [
    { from: 'Game', to: 'Board', kind: 'composition', multiplicity: '1 → 1', why: 'A game owns its board.' },
    { from: 'Board', to: 'Piece', kind: 'aggregation', multiplicity: '1 → 0..32', why: 'Pieces stand on squares; captures remove them.' },
    { from: 'King', to: 'Piece', kind: 'inheritance', multiplicity: '', why: 'A king is a piece with its own movement.' },
    { from: 'Queen', to: 'Piece', kind: 'inheritance', multiplicity: '', why: 'A queen is a piece with its own movement.' },
    { from: 'Rook', to: 'Piece', kind: 'inheritance', multiplicity: '', why: 'A rook is a piece with its own movement.' },
    { from: 'Bishop', to: 'Piece', kind: 'inheritance', multiplicity: '', why: 'A bishop is a piece with its own movement.' },
    { from: 'Knight', to: 'Piece', kind: 'inheritance', multiplicity: '', why: 'A knight is a piece with its own movement.' },
    { from: 'Pawn', to: 'Piece', kind: 'inheritance', multiplicity: '', why: 'A pawn is a piece with its own movement.' },
  ],
  model: {
    types: [
      t('game', 'Game', 'class', ['problem:rules', 'hasLegalMove:rules', 'move:rules'], [['board', 'board']]),
      t('board', 'Board', 'class', ['at:board', 'put:board', 'pathClear:board', 'pieces:board', 'attacked:board', 'kingOf:board'], [['squares', 'piece']]),
      t('piece', 'Piece', 'abstract', ['canMove:movement']),
      t('king', 'King', 'class', ['canMove:movement'], [], ['piece']),
      t('queen', 'Queen', 'class', ['canMove:movement'], [], ['piece']),
      t('rook', 'Rook', 'class', ['canMove:movement'], [], ['piece']),
      t('bishop', 'Bishop', 'class', ['canMove:movement'], [], ['piece']),
      t('knight', 'Knight', 'class', ['canMove:movement'], [], ['piece']),
      t('pawn', 'Pawn', 'class', ['canMove:movement'], [], ['piece']),
    ],
  },
  patterns: [
    { name: 'Polymorphism (template of an abstract piece)', where: 'Piece.canMove overridden per piece', why: 'Each piece’s movement lives in its own class; the game never switches on piece type.' },
    { name: 'Try-and-undo (command-like move)', where: 'Game.problem', why: 'The only reliable way to know whether a move exposes your king is to make it and look.' },
    { name: 'Factory map', where: 'MAKERS', why: 'Creates pieces from letters for both the standard set-up and custom positions.' },
  ],
  simulate,
  code: [
    { src: 'abstract canMove(board: Board, from: Square, to: Square): boolean;', what: 'Each piece answers “can I get there by my rules?”.', why: 'Movement varies by piece; the rest of the game is shared.', how: 'Overridden in six subclasses.' },
    { src: '// Straight moves need empty squares; diagonal moves need an enemy to capture.', what: 'The pawn is the only piece that moves and captures differently.', why: 'That asymmetry must be explicit.', how: 'Three branches: one step, double first step, diagonal capture.' },
    { src: 'for (let x = f[0] + sx, y = f[1] + sy; x !== to[0] || y !== to[1]; x += sx, y += sy) if (this.at([x, y]) !== null) return false;', what: 'Squares strictly between from and to must be empty.', why: 'Rooks, bishops and queens cannot jump.', how: 'Step by the sign of each direction until the target.' },
    { src: '// Try the move, look for check on our own king, then undo it.', what: 'Self-check detection.', why: 'Pins and discovered attacks are hard to reason about; simulating is exact.', how: 'Put, test, restore both squares.' },
    { src: 'for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if (this.problem(from, [x, y]) === null) return true;', what: 'Any legal move at all?', why: 'No legal move means checkmate (if in check) or stalemate.', how: 'Reuses the same legality check; stops at the first legal move.' },
    { src: "status = check ? ' checkmate' : ' stalemate';", what: 'Mate vs stalemate.', why: 'Both mean “no legal move”; check decides which.', how: 'The game is then over.' },
  ],
  sample: [mv('f2', 'f3'), mv('e7', 'e5'), mv('g2', 'g4'), mv('d8', 'h4')],
  cases: [
    { name: 'fastest checkmate', kind: 'example', input: [mv('f2', 'f3'), mv('e7', 'e5'), mv('g2', 'g4'), mv('d8', 'h4'), mv('a2', 'a3')], expected: ['white f2-f3', 'black e7-e5', 'white g2-g4', 'black Qd8-h4 checkmate', 'refused: game over'], why: 'Mate detection uses full legal-move generation.' },
    { name: 'illegal moves from the start', kind: 'failure', input: [mv('e2', 'e5'), mv('g1', 'g3'), mv('e7', 'e5'), mv('f1', 'c4'), mv('e1', 'e2'), mv('e3', 'e4'), mv('g1', 'f3')], expected: ['refused: illegal move for pawn', 'refused: illegal move for knight', "refused: it is white's turn", 'refused: illegal move for bishop', 'refused: e2 holds your own piece', 'refused: no piece on e3', 'white Ng1-f3'], why: 'Each rule refuses with its reason; a legal move still works afterwards.' },
    { name: 'pin, promotion with check, stalemate', kind: 'edge', input: [{ op: 'setup', pieces: { e1: 'K', e2: 'R', e8: 'r', a8: 'k' }, turn: 'white' }, mv('e2', 'd2'), mv('e2', 'e8'), { op: 'setup', pieces: { e1: 'K', e8: 'k', a7: 'P' }, turn: 'white' }, mv('a7', 'a8'), { op: 'setup', pieces: { a8: 'k', b5: 'Q', h1: 'K' }, turn: 'white' }, mv('b5', 'b6')], expected: ['position set, white to move', 'refused: king would be in check', 'white Re2xe8 check', 'position set, white to move', 'white a7-a8=Q check', 'position set, white to move', 'white Qb5-b6 stalemate'], why: 'A pinned rook may only move along the pin; promotion gives check; no legal move without check is stalemate.' },
  ],
  invalid: [
    { name: 'off-board square', input: [mv('z9', 'e4')], error: 'Bad square', why: 'Squares are a1..h8.' },
    { name: 'position without a black king', input: [{ op: 'setup', pieces: { e1: 'K' }, turn: 'white' }], error: 'needs one black king', why: 'Check detection needs both kings.' },
    { name: 'unknown piece letter', input: [{ op: 'setup', pieces: { e1: 'K', e8: 'k', d4: 'X' }, turn: 'white' }], error: 'Unknown piece', why: 'Pieces are K Q R B N P.' },
  ],
  edgeCases: ['A pinned piece moving off the pin line.', 'Pawn double step blocked by a piece on the first square.', 'Stalemate (no legal move, not in check).', 'Promotion that gives check.'],
  extensions: ['Castling with “has moved” flags and attacked-square checks.', 'En passant via the last move record.', 'Move history with undo, and PGN export.'],
  alternatives: [
    { name: 'One big switch on piece type', tradeoff: 'Everything in one place; every variant or rule touches it.' },
    { name: 'Precomputed attack tables / bitboards', tradeoff: 'Orders of magnitude faster for engines; far harder to read.' },
  ],
  tradeoffs: [
    { decision: 'Self-check detection', chose: 'Make the move and test', gaveUp: 'Speed (fine for a two-player game, not for a search engine).' },
    { decision: 'Rules scope', chose: 'No castling / en passant', gaveUp: 'Complete chess (left as requirement changes).' },
  ],
  hints: ['Which rules belong to a piece and which to the game?', 'How can you tell a move leaves your king attacked, even for pins and discovered checks?', 'Abstract Piece with canMove per piece; the game checks turn, own-piece capture, path, then tries the move and tests for check; reuse it to find mate.'],
  rubric: [
    { dimension: 'Polymorphism', weak: 'Switch on type.', solid: 'Piece classes.', strong: 'Piece classes with shared board helpers (path, attack).' },
    { dimension: 'Legality', weak: 'Movement only.', solid: 'Blocked paths and captures.', strong: 'Self-check via try-and-undo.' },
    { dimension: 'Game end', weak: 'None.', solid: 'Check detection.', strong: 'Checkmate vs stalemate from legal-move generation.' },
    { dimension: 'Testability', weak: 'Only from the start position.', solid: 'Scripted moves.', strong: 'Custom positions for targeted tests.' },
  ],
  requirementChanges: [
    { change: 'Add castling.', impact: 'King and rook need history; squares between must be empty and not attacked.', response: 'A hasMoved flag on pieces; a special case in Game.move that moves both pieces after checking the three squares.' },
    { change: 'Add a variant piece (e.g. an Archbishop: bishop + knight).', impact: 'A new movement rule.', response: 'A new Piece subclass combining both checks and a letter in MAKERS; nothing else changes.' },
  ],
  assessment: [
    { competency: 'conceptual', prompt: 'Why test self-check by making the move instead of checking pins directly?', answer: 'Pins, discovered attacks and king moves into attacked squares all reduce to “is my king attacked after this move”, which simulating answers exactly with one rule.', why: 'One general mechanism beats many special cases.' },
    { competency: 'predictive', prompt: 'Black king a8 alone; white queen b6, white king far away; black to move. Status?', options: ['Check', 'Checkmate', 'Stalemate'], answer: 2, why: 'a7, b7, b8 are all attacked, but a8 is not.' },
  ],
};
