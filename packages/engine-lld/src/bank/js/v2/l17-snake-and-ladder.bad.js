// Planted bug: the game reads the jump's stored end instead of asking it, so a portal leaves the player where they landed.
// Snake and Ladder (lld-17), v2: requirement change "Boards with portals that move you to a random square."
// A Portal is a new Jump whose end is asked from an injected random source at landing.
// The dice is injected (a scripted one here), so every game can be replayed exactly.

class ScriptedDice {
  constructor() {
    this.next = null;
  }
  set(value) {
    if (!Number.isInteger(value) || value < 1 || value > 6) throw new Error('Dice shows 1 to 6');
    this.next = value;
  }
  roll() {
    if (this.next === null) throw new Error('No dice value loaded');
    const v = this.next;
    this.next = null;
    return v;
  }
}

class Jump {
  constructor(start, end) {
    this.start = start;
    this.end = end;
  }
  destination() {
    return this.end;
  }
}

class ScriptedSquares {
  constructor() {
    this.next = null;
  }
  set(square) {
    this.next = square;
  }
  pick() {
    if (this.next === null) throw new Error('No portal value loaded');
    const v = this.next;
    this.next = null;
    return v;
  }
}

class Portal extends Jump {
  constructor(start, size, source) {
    super(start, start);
    this.kind = 'portal';
    this.size = size;
    this.source = source;
  }
  destination() {
    const to = this.source.pick();
    if (!Number.isInteger(to) || to < 1 || to > this.size) throw new Error(`Portal square ${to} is off the board`);
    return to;
  }
}

class Snake extends Jump {
  constructor(start, end) {
    super(start, end);
    this.kind = 'snake';
  }
}

class Ladder extends Jump {
  constructor(start, end) {
    super(start, end);
    this.kind = 'ladder';
  }
}

class Board {
  constructor(size, jumps) {
    this.size = size;
    this.jumps = new Map();
    for (const j of jumps) {
      if (j instanceof Snake && j.end >= j.start) throw new Error(`Snake at ${j.start} must go down`);
      if (j instanceof Ladder && j.end <= j.start) throw new Error(`Ladder at ${j.start} must go up`);
      if (j.start <= 1 || j.start >= size || j.end < 1 || j.end > size) throw new Error(`Jump ${j.start}→${j.end} is off the board`);
      if (this.jumps.has(j.start)) throw new Error(`Two jumps start at ${j.start}`);
      this.jumps.set(j.start, j);
    }
    // No chains: a jump may not end where another starts, so one move has at most one jump.
    for (const j of this.jumps.values()) if (!(j instanceof Portal) && this.jumps.has(j.end)) throw new Error(`A jump ends at ${j.end}, where another starts`);
  }
  jumpAt(square) {
    return this.jumps.get(square) ?? null;
  }
}

class Player {
  constructor(name) {
    this.name = name;
    this.position = 0;
  }
}

class Game {
  constructor(board, players, dice) {
    this.board = board;
    this.players = players;
    this.dice = dice;
    this.turnIndex = 0;
    this.winner = null;
    if (players.length < 2) throw new Error('At least two players');
  }
  playTurn() {
    if (this.winner !== null) return 'refused: game over';
    const p = this.players[this.turnIndex % this.players.length];
    this.turnIndex += 1;
    const rolled = this.dice.roll();
    const from = p.position;
    const target = from + rolled;
    // Exact finish: overshooting the last square wastes the turn.
    if (target > this.board.size) return `${p.name} rolls ${rolled}: ${from} stays (needs ${this.board.size - from})`;
    p.position = target;
    let line = `${p.name} rolls ${rolled}: ${from}→${target}`;
    const jump = this.board.jumpAt(target);
    if (jump !== null) {
      p.position = jump.end;
      line += `, ${jump.kind} to ${p.position}`;
    }
    if (p.position === this.board.size) {
      this.winner = p;
      line += ' and wins';
    }
    return line;
  }
}

function simulate(script) {
  const dice = new ScriptedDice();
  const squares = new ScriptedSquares();
  let game = null;
  return script.map((o) => {
    switch (o.op) {
      case 'game': {
        const jumps = [
          ...Object.entries(o.snakes).map(([s, e]) => new Snake(Number(s), e)),
          ...Object.entries(o.ladders).map(([s, e]) => new Ladder(Number(s), e)),
          ...(o.portals ?? []).map((s) => new Portal(s, o.size, squares)),
        ];
        game = new Game(new Board(o.size, jumps), o.players.map((n) => new Player(n)), dice);
        return `board ${o.size}, ${o.players.length} players`;
      }
      case 'roll':
        if (game === null) throw new Error('Start a game first');
        dice.set(o.value);
        if (o.portalTo !== undefined) squares.set(o.portalTo);
        return game.playTurn();
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
