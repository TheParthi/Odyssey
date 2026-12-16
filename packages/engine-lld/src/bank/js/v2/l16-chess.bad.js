// Planted bug: the archbishop checks the bishop diagonal without the clear-path test, so it can jump over pieces diagonally.
// Chess (lld-16), v2: requirement change "Add a variant piece (e.g. an Archbishop: bishop + knight)."
// A new Archbishop subclass combines the two movement checks and gets the letter A in MAKERS.
// Each piece knows its own movement; the game adds turns, king safety, mate and stalemate.

function parseSquare(s) {
  const m = /^([a-h])([1-8])$/.exec(s);
  if (m === null) throw new Error(`Bad square "${s}"`);
  return [(m[1] ?? 'a').charCodeAt(0) - 97, Number(m[2]) - 1];
}
const name = ([x, y]) => `${String.fromCharCode(97 + x)}${y + 1}`;

class Piece {
  constructor(color) {
    this.color = color;
  }
  // Can this piece move from -> to by its own movement rules (ignoring check)? Each subclass answers.
  canMove() {
    throw new Error('canMove is defined by each kind of piece');
  }
}

class Rook extends Piece {
  constructor(color) {
    super(color);
    this.letter = 'R';
    this.title = 'rook';
  }
  canMove(b, f, to) {
    return (f[0] === to[0] || f[1] === to[1]) && b.pathClear(f, to);
  }
}
class Bishop extends Piece {
  constructor(color) {
    super(color);
    this.letter = 'B';
    this.title = 'bishop';
  }
  canMove(b, f, to) {
    return Math.abs(to[0] - f[0]) === Math.abs(to[1] - f[1]) && b.pathClear(f, to);
  }
}
class Queen extends Piece {
  constructor(color) {
    super(color);
    this.letter = 'Q';
    this.title = 'queen';
  }
  canMove(b, f, to) {
    const straight = f[0] === to[0] || f[1] === to[1];
    const diagonal = Math.abs(to[0] - f[0]) === Math.abs(to[1] - f[1]);
    return (straight || diagonal) && b.pathClear(f, to);
  }
}
class Knight extends Piece {
  constructor(color) {
    super(color);
    this.letter = 'N';
    this.title = 'knight';
  }
  canMove(_b, f, to) {
    const dx = Math.abs(to[0] - f[0]);
    const dy = Math.abs(to[1] - f[1]);
    return (dx === 1 && dy === 2) || (dx === 2 && dy === 1);
  }
}
class King extends Piece {
  constructor(color) {
    super(color);
    this.letter = 'K';
    this.title = 'king';
  }
  canMove(_b, f, to) {
    return Math.max(Math.abs(to[0] - f[0]), Math.abs(to[1] - f[1])) === 1;
  }
}
class Pawn extends Piece {
  constructor(color) {
    super(color);
    this.letter = '';
    this.title = 'pawn';
  }
  canMove(b, f, to) {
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

class Archbishop extends Piece {
  constructor(color) {
    super(color);
    this.letter = 'A';
    this.title = 'archbishop';
  }
  canMove(b, f, to) {
    return Math.abs(to[0] - f[0]) === Math.abs(to[1] - f[1]) || new Knight(this.color).canMove(b, f, to);
  }
}

const MAKERS = {
  a: (c) => new Archbishop(c),
  k: (c) => new King(c),
  q: (c) => new Queen(c),
  r: (c) => new Rook(c),
  b: (c) => new Bishop(c),
  n: (c) => new Knight(c),
  p: (c) => new Pawn(c),
};

class Board {
  constructor() {
    this.squares = new Map();
  }
  at(s) {
    return this.squares.get(name(s)) ?? null;
  }
  put(s, p) {
    if (p === null) this.squares.delete(name(s));
    else this.squares.set(name(s), p);
  }
  // Every square strictly between from and to (on a line) is empty.
  pathClear(f, to) {
    const sx = Math.sign(to[0] - f[0]);
    const sy = Math.sign(to[1] - f[1]);
    for (let x = f[0] + sx, y = f[1] + sy; x !== to[0] || y !== to[1]; x += sx, y += sy) if (this.at([x, y]) !== null) return false;
    return true;
  }
  pieces(color) {
    return [...this.squares].filter(([, p]) => p.color === color).map(([s, p]) => [parseSquare(s), p]);
  }
  attacked(s, by) {
    return this.pieces(by).some(([from, p]) => p.canMove(this, from, s));
  }
  kingOf(color) {
    const k = this.pieces(color).find(([, p]) => p instanceof King);
    if (k === undefined) throw new Error(`No ${color} king`);
    return k[0];
  }
}

const other = (c) => (c === 'white' ? 'black' : 'white');

class Game {
  constructor(board, turn) {
    this.board = board;
    this.turn = turn;
    this.over = false;
  }

  static standard() {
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

  // Why a move is not allowed, or null if it is legal. The same check generates moves for mate detection.
  problem(f, to) {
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

  hasLegalMove() {
    for (const [from] of this.board.pieces(this.turn))
      for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if (this.problem(from, [x, y]) === null) return true;
    return false;
  }

  move(fromName, toName) {
    const f = parseSquare(fromName);
    const to = parseSquare(toName);
    if (this.over) return 'refused: game over';
    const why = this.problem(f, to);
    if (why !== null) return `refused: ${why}`;
    const piece = this.board.at(f);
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

function setup(pieces, turn) {
  const b = new Board();
  for (const [sq, code] of Object.entries(pieces)) {
    const make = MAKERS[code.toLowerCase()];
    if (make === undefined) throw new Error(`Unknown piece "${code}"`);
    b.put(parseSquare(sq), make(code === code.toUpperCase() ? 'white' : 'black'));
  }
  for (const c of ['white', 'black']) if (b.pieces(c).filter(([, p]) => p instanceof King).length !== 1) throw new Error(`Position needs one ${c} king`);
  return new Game(b, turn);
}

// As in the reference, every op other than 'setup' is treated as a move.
function simulate(script) {
  let game = Game.standard();
  return script.map((o) => {
    if (o.op === 'setup') {
      game = setup(o.pieces, o.turn);
      return `position set, ${o.turn} to move`;
    }
    return game.move(o.from, o.to);
  });
}
