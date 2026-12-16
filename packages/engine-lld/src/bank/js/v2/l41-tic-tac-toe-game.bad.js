// Planted bug: in gravity mode the bot still considers every free cell, so it can place a piece in mid-air.
// Tic Tac Toe Game (lld-41), v2: requirement change "Gravity mode (pieces fall to the lowest free row)."
// A placement rule maps the chosen cell to the cell actually played before the Move is created.
// An n x n board with k in a row to win; moves are commands that can undo themselves; bots use a strategy.

class Board {
  constructor(n) {
    this.n = n;
    this.cells = Array.from({ length: n }, () => Array.from({ length: n }, () => null));
  }
  at(r, c) {
    return this.cells[r]?.[c] ?? null;
  }
  inside(r, c) {
    return r >= 0 && c >= 0 && r < this.n && c < this.n;
  }
  set(r, c, mark) {
    const row = this.cells[r];
    if (row !== undefined) row[c] = mark;
  }
  // Only lines through the last move can have just become a win: check 4 directions from it.
  wins(r, c, mark, k) {
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      let count = 1;
      for (const s of [1, -1]) {
        for (let i = 1; this.inside(r + s * dr * i, c + s * dc * i) && this.at(r + s * dr * i, c + s * dc * i) === mark; i += 1) count += 1;
      }
      if (count >= k) return true;
    }
    return false;
  }
  free() {
    const out = [];
    for (let r = 0; r < this.n; r += 1) for (let c = 0; c < this.n; c += 1) if (this.at(r, c) === null) out.push([r, c]);
    return out;
  }
  render() {
    return this.cells.map((row) => row.map((x) => x ?? '.').join('')).join('/');
  }
}

// Command: a move knows how to undo itself.
class Move {
  constructor(player, row, col) {
    this.player = player;
    this.row = row;
    this.col = col;
  }
  apply(b) {
    b.set(this.row, this.col, this.player.mark);
  }
  undo(b) {
    b.set(this.row, this.col, null);
  }
}

// Placement rules: which cell a chosen (row, col) becomes, and which cells can be played at all.
class FreePlacement {
  place(board, row, col) {
    return [row, col];
  }
  playable(board) {
    return board.free();
  }
}

class GravityPlacement {
  // The piece falls to the lowest free row of its column; null when the column is full.
  place(board, row, col) {
    if (!board.inside(0, col)) return [row, col];
    for (let r = board.n - 1; r >= 0; r -= 1) if (board.at(r, col) === null) return [r, col];
    return null;
  }
  playable(board) {
    return board.free();
    const out = [];
    for (let c = 0; c < board.n; c += 1) {
      const cell = this.place(board, 0, c);
      if (cell !== null) out.push(cell);
    }
    return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }
}

// Chooses a cell for a computer player, with a short reason.
class RuleBot {
  choose(board, me, others, k, cells) {
    const free = cells;
    const tryMark = (mark) =>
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
    if (free.some(([r, c]) => r === mid && c === mid)) return [mid, mid, 'centre'];
    const first = free[0];
    if (first === undefined) throw new Error('No free cell');
    return [first[0], first[1], 'first free'];
  }
}

class Player {
  constructor(name, mark, strategy) {
    this.name = name;
    this.mark = mark;
    this.strategy = strategy;
  }
}

class Game {
  constructor(n, k, players, placement) {
    this.k = k;
    this.placement = placement;
    this.players = players;
    this.history = [];
    this.turn = 0;
    this.result = null;
    if (!Number.isInteger(n) || n < 3 || !Number.isInteger(k) || k < 3 || k > n) throw new Error('Need n ≥ 3 and 3 ≤ k ≤ n');
    if (players.length < 2 || new Set(players.map((p) => p.mark)).size !== players.length) throw new Error('Need at least two players with different marks');
    this.board = new Board(n);
  }
  current() {
    const p = this.players[this.turn % this.players.length];
    if (p === undefined) throw new Error('No players');
    return p;
  }
  describe() {
    return `${this.board.n}×${this.board.n}, ${this.k} in a row${this.placement instanceof GravityPlacement ? ' (gravity)' : ''}: ${this.players.map((p) => `${p.name} (${p.mark})`).join(' vs ')}; ${this.current().name} to move`;
  }

  move(row, col) {
    if (this.current().strategy !== null) return `refused: it is ${this.current().name}'s turn (a bot)`;
    const cell = this.placement.place(this.board, row, col);
    if (cell === null) return this.result !== null ? 'refused: game over' : `refused: column ${col} is full`;
    return this.play(cell[0], cell[1], '');
  }

  bot() {
    const me = this.current();
    if (me.strategy === null) return `refused: ${me.name} is not a bot`;
    if (this.result !== null) return 'refused: game over';
    const [r, c, why] = me.strategy.choose(this.board, me, this.players.filter((p) => p !== me), this.k, this.placement.playable(this.board));
    return this.play(r, c, ` [${why}]`);
  }

  undo() {
    const last = this.history.pop();
    if (last === undefined) return 'refused: nothing to undo';
    last.undo(this.board);
    this.turn -= 1;
    this.result = null;
    return `undo ${last.player.name}'s ${last.player.mark} at (${last.row},${last.col}); ${this.current().name} to move`;
  }

  render() {
    return this.board.render();
  }

  play(row, col, why) {
    if (!this.board.inside(row, col)) throw new Error(`(${row},${col}) is off the board`);
    if (this.result !== null) return 'refused: game over';
    if (this.board.at(row, col) !== null) return `refused: (${row},${col}) is taken`;
    const p = this.current();
    const m = new Move(p, row, col);
    m.apply(this.board);
    this.history.push(m);
    this.turn += 1;
    const head = `${p.name} ${p.mark} at (${row},${col})${why}`;
    if (this.board.wins(row, col, p.mark, this.k)) this.result = `${p.name} wins`;
    else if (this.board.free().length === 0) this.result = 'draw';
    return `${head}; ${this.result ?? `${this.current().name} to move`}`;
  }
}

function simulate(script) {
  let g = null;
  const need = () => {
    if (g === null) throw new Error('Start a game first');
    return g;
  };
  const bot = new RuleBot();
  return script.map((o) => {
    switch (o.op) {
      case 'start':
        g = new Game(o.n, o.k, o.players.map((p) => new Player(p.name, p.mark, p.bot ? bot : null)), o.gravity === true ? new GravityPlacement() : new FreePlacement());
        return g.describe();
      case 'move':
        return need().move(o.row, o.col);
      case 'bot':
        return need().bot();
      case 'undo':
        return need().undo();
      case 'board':
        return need().render();
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
