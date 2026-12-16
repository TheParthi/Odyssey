import type { Expr, Pos, Stmt } from './ast.js';
import { SyntaxFault, tokenize, type Token } from './lexer.js';

/**
 * A recursive-descent parser for Ody.
 *
 * Every failure is a `SyntaxFault` carrying a source offset **and a remedy**, because `Q-G2`
 * requires every failure state to name a next action and a parser is where a beginner meets
 * most of them. "Unexpected token" is not a next action.
 */
export function parse(source: string): ReadonlyArray<Stmt> {
  return new Parser(tokenize(source)).program();
}

const COMPARE = new Set(['==', '!=', '<', '>', '<=', '>=', 'in']);
const ADD = new Set(['+', '-']);
const MUL = new Set(['*', '/', '//', '%']);

class Parser {
  private i = 0;

  constructor(private readonly tokens: ReadonlyArray<Token>) {}

  private peek(offset = 0): Token {
    return (
      this.tokens[this.i + offset] ?? {
        kind: 'eof',
        value: '',
        at: 0,
        line: 0,
        col: 0,
      }
    );
  }

  private pos(t: Token = this.peek()): Pos {
    return { at: t.at, line: t.line };
  }

  private at(kind: Token['kind'], value?: string): boolean {
    const t = this.peek();
    return t.kind === kind && (value === undefined || t.value === value);
  }

  private take(): Token {
    const t = this.peek();
    this.i += 1;
    return t;
  }

  private expect(kind: Token['kind'], value: string | undefined, remedy: string): Token {
    if (!this.at(kind, value)) {
      const t = this.peek();
      const found = t.kind === 'eof' ? 'the end of the program' : `"${t.value || t.kind}"`;
      throw new SyntaxFault(
        `Expected ${value === undefined ? kind : `"${value}"`} but found ${found}.`,
        t.at,
        remedy,
      );
    }
    return this.take();
  }

  private skipNewlines(): void {
    while (this.at('newline')) this.take();
  }

  program(): ReadonlyArray<Stmt> {
    const body: Stmt[] = [];
    this.skipNewlines();
    while (!this.at('eof')) {
      body.push(this.statement());
      this.skipNewlines();
    }
    return body;
  }

  private block(): ReadonlyArray<Stmt> {
    this.expect('op', ':', 'A block header ends with a colon.');
    this.skipNewlines();
    if (!this.at('indent')) {
      const t = this.peek();
      throw new SyntaxFault(
        'This block is empty.',
        t.at,
        'Indent the lines that belong to it by four spaces, or write `pass` if it should do nothing.',
      );
    }
    this.take();
    const body: Stmt[] = [];
    this.skipNewlines();
    while (!this.at('dedent') && !this.at('eof')) {
      body.push(this.statement());
      this.skipNewlines();
    }
    if (this.at('dedent')) this.take();
    return body;
  }

  private statement(): Stmt {
    const t = this.peek();
    const pos = this.pos(t);

    if (t.kind === 'keyword') {
      switch (t.value) {
        case 'if':
          return this.ifStatement();
        case 'while': {
          this.take();
          const test = this.expression();
          return { kind: 'while', test, body: this.block(), pos };
        }
        case 'for': {
          this.take();
          const name = this.expect('name', undefined, 'Write `for <name> in <something>:`').value;
          this.expect('keyword', 'in', 'A for loop reads `for <name> in <something>:`');
          const iter = this.expression();
          return { kind: 'for', name, iter, body: this.block(), pos };
        }
        case 'def':
          return this.functionDef();
        case 'class':
          return this.classDef();
        case 'return': {
          this.take();
          const value = this.at('newline') || this.at('eof') ? null : this.expression();
          return { kind: 'return', value, pos };
        }
        case 'break':
          this.take();
          return { kind: 'break', pos };
        case 'continue':
          this.take();
          return { kind: 'continue', pos };
        case 'pass':
          this.take();
          return { kind: 'pass', pos };
        case 'raise': {
          this.take();
          return { kind: 'raise', value: this.expression(), pos };
        }
        case 'try':
          return this.tryStatement();
        default:
          break;
      }
    }

    const expr = this.expression();
    if (this.at('op', '=') || ['+=', '-=', '*=', '/='].some((o) => this.at('op', o))) {
      const op = this.take().value;
      const value = this.expression();
      if (expr.kind !== 'name' && expr.kind !== 'index' && expr.kind !== 'attr') {
        throw new SyntaxFault(
          'This is not something you can assign to.',
          expr.pos.at,
          'The left of `=` must be a name, a list position like `items[0]`, or an attribute like `self.count`.',
        );
      }
      return op === '='
        ? { kind: 'assign', target: expr, value, pos }
        : { kind: 'assign', target: expr, value, op, pos };
    }
    return { kind: 'expr', expr, pos };
  }

  private ifStatement(): Stmt {
    const pos = this.pos();
    this.expect('keyword', 'if', '');
    const branches: Array<{ test: Expr; body: ReadonlyArray<Stmt> }> = [];
    branches.push({ test: this.expression(), body: this.block() });
    let orelse: ReadonlyArray<Stmt> = [];
    this.skipNewlines();
    while (this.at('keyword', 'elif')) {
      this.take();
      branches.push({ test: this.expression(), body: this.block() });
      this.skipNewlines();
    }
    if (this.at('keyword', 'else')) {
      this.take();
      orelse = this.block();
    }
    return { kind: 'if', branches, orelse, pos };
  }

  private tryStatement(): Stmt {
    const pos = this.pos();
    this.expect('keyword', 'try', '');
    const body = this.block();
    this.skipNewlines();
    this.expect('keyword', 'except', 'A `try:` block needs an `except:` block after it.');
    let name: string | null = null;
    if (this.at('name')) name = this.take().value;
    return { kind: 'try', body, name, handler: this.block(), pos };
  }

  private functionDef(): Extract<Stmt, { kind: 'def' }> {
    const pos = this.pos();
    this.expect('keyword', 'def', '');
    const name = this.expect('name', undefined, 'Write `def name(parameters):`').value;
    this.expect('op', '(', 'A function definition needs brackets, even with no parameters.');
    const params: string[] = [];
    while (!this.at('op', ')')) {
      params.push(this.expect('name', undefined, 'Parameters are plain names.').value);
      if (this.at('op', ',')) this.take();
      else break;
    }
    this.expect('op', ')', 'Close the bracket after the parameters.');
    return { kind: 'def', name, params, body: this.block(), pos };
  }

  private classDef(): Stmt {
    const pos = this.pos();
    this.expect('keyword', 'class', '');
    const name = this.expect('name', undefined, 'Write `class Name:`').value;
    let base: string | null = null;
    if (this.at('op', '(')) {
      this.take();
      if (this.at('name')) base = this.take().value;
      this.expect('op', ')', 'Close the bracket after the parent class.');
    }
    this.expect('op', ':', 'A class header ends with a colon.');
    this.skipNewlines();
    this.expect('indent', undefined, 'Indent the methods inside the class.');
    const methods: Array<Extract<Stmt, { kind: 'def' }>> = [];
    this.skipNewlines();
    while (!this.at('dedent') && !this.at('eof')) {
      if (this.at('keyword', 'pass')) {
        this.take();
        this.skipNewlines();
        continue;
      }
      if (!this.at('keyword', 'def')) {
        const t = this.peek();
        throw new SyntaxFault(
          'Only methods can go directly inside a class in Ody.',
          t.at,
          'Move this line into a method, or into `__init__`.',
        );
      }
      methods.push(this.functionDef());
      this.skipNewlines();
    }
    if (this.at('dedent')) this.take();
    return { kind: 'class', name, base, methods, pos };
  }

  /* ----------------------------------------------------------- expressions */

  expression(): Expr {
    return this.orExpr();
  }

  private orExpr(): Expr {
    let left = this.andExpr();
    while (this.at('keyword', 'or')) {
      const pos = this.pos();
      this.take();
      left = { kind: 'binary', op: 'or', left, right: this.andExpr(), pos };
    }
    return left;
  }

  private andExpr(): Expr {
    let left = this.notExpr();
    while (this.at('keyword', 'and')) {
      const pos = this.pos();
      this.take();
      left = { kind: 'binary', op: 'and', left, right: this.notExpr(), pos };
    }
    return left;
  }

  private notExpr(): Expr {
    if (this.at('keyword', 'not')) {
      const pos = this.pos();
      this.take();
      return { kind: 'unary', op: 'not', operand: this.notExpr(), pos };
    }
    return this.comparison();
  }

  private comparison(): Expr {
    let left = this.additive();
    for (;;) {
      const t = this.peek();
      const isIn = t.kind === 'keyword' && t.value === 'in';
      if (!(isIn || (t.kind === 'op' && COMPARE.has(t.value)))) break;
      const pos = this.pos(t);
      this.take();
      left = { kind: 'binary', op: t.value, left, right: this.additive(), pos };
    }
    return left;
  }

  private additive(): Expr {
    let left = this.multiplicative();
    while (this.at('op') && ADD.has(this.peek().value)) {
      const t = this.take();
      left = {
        kind: 'binary',
        op: t.value,
        left,
        right: this.multiplicative(),
        pos: this.pos(t),
      };
    }
    return left;
  }

  private multiplicative(): Expr {
    let left = this.unary();
    while (this.at('op') && MUL.has(this.peek().value)) {
      const t = this.take();
      left = { kind: 'binary', op: t.value, left, right: this.unary(), pos: this.pos(t) };
    }
    return left;
  }

  private unary(): Expr {
    if (this.at('op', '-')) {
      const t = this.take();
      return { kind: 'unary', op: '-', operand: this.unary(), pos: this.pos(t) };
    }
    return this.postfix();
  }

  private postfix(): Expr {
    let target = this.primary();
    for (;;) {
      if (this.at('op', '(')) {
        const t = this.take();
        const args: Expr[] = [];
        while (!this.at('op', ')')) {
          args.push(this.expression());
          if (this.at('op', ',')) this.take();
          else break;
        }
        this.expect('op', ')', 'Close the bracket after the arguments.');
        target = { kind: 'call', callee: target, args, pos: this.pos(t) };
        continue;
      }
      if (this.at('op', '[')) {
        const t = this.take();
        const key = this.expression();
        this.expect('op', ']', 'Close the square bracket.');
        target = { kind: 'index', target, key, pos: this.pos(t) };
        continue;
      }
      if (this.at('op', '.')) {
        const t = this.take();
        const name = this.expect('name', undefined, 'Write the attribute name after the dot.').value;
        target = { kind: 'attr', target, name, pos: this.pos(t) };
        continue;
      }
      return target;
    }
  }

  private primary(): Expr {
    const t = this.peek();
    const pos = this.pos(t);

    if (t.kind === 'number') {
      this.take();
      return { kind: 'num', value: Number(t.value), pos };
    }
    if (t.kind === 'string') {
      this.take();
      return { kind: 'str', value: t.value, pos };
    }
    if (t.kind === 'name') {
      this.take();
      return { kind: 'name', name: t.value, pos };
    }
    if (t.kind === 'keyword' && (t.value === 'True' || t.value === 'False')) {
      this.take();
      return { kind: 'bool', value: t.value === 'True', pos };
    }
    if (t.kind === 'keyword' && t.value === 'None') {
      this.take();
      return { kind: 'none', pos };
    }
    if (this.at('op', '(')) {
      this.take();
      const inner = this.expression();
      this.expect('op', ')', 'Close the bracket.');
      return inner;
    }
    if (this.at('op', '[')) {
      this.take();
      const items: Expr[] = [];
      while (!this.at('op', ']')) {
        items.push(this.expression());
        if (this.at('op', ',')) this.take();
        else break;
      }
      this.expect('op', ']', 'Close the square bracket.');
      return { kind: 'list', items, pos };
    }
    if (this.at('op', '{')) {
      this.take();
      const entries: Array<readonly [Expr, Expr]> = [];
      while (!this.at('op', '}')) {
        const key = this.expression();
        this.expect('op', ':', 'A dictionary entry reads `key: value`.');
        entries.push([key, this.expression()] as const);
        if (this.at('op', ',')) this.take();
        else break;
      }
      this.expect('op', '}', 'Close the curly bracket.');
      return { kind: 'dict', entries, pos };
    }

    throw new SyntaxFault(
      t.kind === 'eof'
        ? 'The program ended in the middle of something.'
        : `Ody did not expect "${t.value || t.kind}" here.`,
      t.at,
      'Check for a missing value, a stray operator, or an unclosed bracket on the line above.',
    );
  }
}
