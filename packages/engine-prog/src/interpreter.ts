import type { Expr, Pos, Stmt } from './ast.js';
import { parse } from './parser.js';
import { SyntaxFault } from './lexer.js';
import {
  NONE,
  SNAP_DEPTH,
  Scope,
  bool,
  equal,
  num,
  repr,
  snap,
  str,
  truthy,
  typeName,
  type Snap,
  type Value,
} from './values.js';

/**
 * The Ody interpreter: a tree-walking evaluator with a step budget and a recorded call stack.
 *
 * **Safety.** There is no `eval`, no `Function` constructor, no DOM access and no network. A
 * learner's program cannot reach anything outside this file's own data structures, which is why
 * running it in the browser is safe at all. The worker it runs in is a second boundary, not the
 * first one.
 *
 * **Termination.** Every statement and every loop iteration costs a step, and the budget is
 * finite, so `while True: pass` stops with a legible message instead of freezing the tab. This
 * is enforced in the interpreter rather than by a worker timeout, because a timeout cannot say
 * *where* the program was when it ran out.
 *
 * **Provenance.** Everything this engine reports is `real`: an output line was printed because
 * the program printed it, and a step count is a count of steps taken. Nothing is predicted.
 */

export interface Frame {
  readonly fn: string;
  readonly line: number;
  readonly vars: ReadonlyArray<readonly [string, Snap]>;
}

/** One inspectable moment. The debugger walks these; nothing between them is invented. */
export interface Step {
  readonly index: number;
  readonly line: number;
  readonly label: string;
  /** The call stack at this moment, innermost last. */
  readonly stack: ReadonlyArray<Frame>;
  /** Output produced so far, so stepping back shows the output as it was then. */
  readonly outputLines: number;
}

export interface RuntimeFault {
  readonly message: string;
  readonly at: number;
  readonly line: number;
  readonly remedy: string;
  /** The call stack where it happened — the thing M09 teaches debugging from. */
  readonly stack: ReadonlyArray<Frame>;
}

export interface RunResult {
  readonly output: ReadonlyArray<string>;
  readonly steps: ReadonlyArray<Step>;
  readonly fault: RuntimeFault | null;
  readonly syntaxFault: { message: string; at: number; remedy: string } | null;
  /** Statements executed. A real count, not an estimate. */
  readonly stepsTaken: number;
  readonly budget: number;
  readonly exhausted: boolean;
  /** Globals at the end, for exercises that check a variable rather than output. */
  readonly globals: ReadonlyArray<readonly [string, Snap]>;
}

export interface RunOptions {
  /** Maximum statements. Default 200_000: enough for every lesson, instant to exhaust a loop. */
  readonly budget?: number;
  /** Maximum recorded steps. Recording every step of a long program would exhaust memory. */
  readonly maxSteps?: number;
  /** Lines the program reads with `input()`. */
  readonly stdin?: ReadonlyArray<string>;
  /**
   * How deeply the final globals are snapshotted. The default suits the inspector; a caller
   * that reads a value back as *data* — `@odyssey/engine-http` does — asks for more, and gets
   * a visible `…` rather than a quietly flattened value if it still is not enough.
   */
  readonly globalsDepth?: number;
}

export const ENGINE_ID = 'ody@1';
export const LANGUAGE = 'Ody 1';

/**
 * A dictionary key, as a string.
 *
 * Text keys are their own text. The first version used `repr(v, 1)`, which JSON-quotes a
 * string, so `{"a": 1}` stored the key `"a"` *with the quotes* and `for k in d` printed
 * `"a"` instead of `a`. Caught by the engine's own tests before any lesson existed.
 */
function keyOf(v: Value): string {
  return v.t === 'str' ? v.v : repr(v, 1);
}

class OdyError extends Error {
  /** The stack at the moment it was raised, captured before the frames unwind. */
  raisedIn: ReadonlyArray<Frame> | undefined;

  constructor(
    readonly odyMessage: string,
    readonly pos: Pos,
    readonly remedy: string,
  ) {
    super(odyMessage);
  }
}

class Raised extends Error {
  constructor(readonly value: Value) {
    super('raised');
  }
}

class BreakSignal extends Error {}
class ContinueSignal extends Error {}
class ReturnSignal extends Error {
  constructor(readonly value: Value) {
    super('return');
  }
}
class Exhausted extends Error {}

export function run(source: string, options: RunOptions = {}): RunResult {
  const budget = options.budget ?? 200_000;
  const maxSteps = options.maxSteps ?? 600;

  let program: ReadonlyArray<Stmt>;
  try {
    program = parse(source);
  } catch (err) {
    if (err instanceof SyntaxFault) {
      return {
        output: [],
        steps: [],
        fault: null,
        syntaxFault: { message: err.message, at: err.at, remedy: err.remedy },
        stepsTaken: 0,
        budget,
        exhausted: false,
        globals: [],
      };
    }
    throw err;
  }

  return new Interpreter(
    budget,
    maxSteps,
    options.stdin ?? [],
    options.globalsDepth ?? SNAP_DEPTH,
  ).run(program);
}

class Interpreter {
  private readonly output: string[] = [];
  private readonly steps: Step[] = [];
  private readonly globals = new Scope();
  private readonly callStack: Array<{ fn: string; line: number; scope: Scope }> = [];
  private taken = 0;
  private exhausted = false;
  private stdinAt = 0;

  constructor(
    private readonly budget: number,
    private readonly maxSteps: number,
    private readonly stdin: ReadonlyArray<string>,
    private readonly globalsDepth: number = SNAP_DEPTH,
  ) {}

  run(program: ReadonlyArray<Stmt>): RunResult {
    this.callStack.push({ fn: '<program>', line: 1, scope: this.globals });
    let fault: RuntimeFault | null = null;
    try {
      this.execBlock(program, this.globals);
    } catch (err) {
      if (err instanceof Exhausted) {
        this.exhausted = true;
      } else if (err instanceof OdyError) {
        fault = {
          message: err.odyMessage,
          at: err.pos.at,
          line: err.pos.line,
          remedy: err.remedy,
          stack: err.raisedIn ?? this.snapshotStack(err.pos.line),
        };
      } else if (err instanceof Raised) {
        fault = {
          message: `The program raised ${repr(err.value)} and nothing caught it.`,
          at: 0,
          line: this.currentLine(),
          remedy: 'Wrap the call in `try:` / `except:`, or fix the condition that raises it.',
          stack: this.snapshotStack(this.currentLine()),
        };
      } else if (err instanceof ReturnSignal) {
        fault = {
          message: '`return` outside a function.',
          at: 0,
          line: this.currentLine(),
          remedy: 'Only a function body can return. Remove it, or put it inside a `def`.',
          stack: this.snapshotStack(this.currentLine()),
        };
      } else {
        throw err;
      }
    }

    return {
      output: this.output,
      steps: this.steps,
      fault,
      syntaxFault: null,
      stepsTaken: this.taken,
      budget: this.budget,
      exhausted: this.exhausted,
      globals: [...this.globals.vars.entries()]
        .filter(([, v]) => v.t !== 'builtin')
        .map(([k, v]) => [k, snap(v, 0, this.globalsDepth)] as const),
    };
  }

  private currentLine(): number {
    return this.callStack[this.callStack.length - 1]?.line ?? 1;
  }

  private snapshotStack(line: number): ReadonlyArray<Frame> {
    return this.callStack.map((f, i) => ({
      fn: f.fn,
      line: i === this.callStack.length - 1 ? line : f.line,
      vars: [...f.scope.vars.entries()]
        .filter(([, v]) => v.t !== 'builtin' && v.t !== 'class')
        .map(([k, v]) => [k, snap(v)] as const),
    }));
  }

  private tick(stmt: Stmt, label: string): void {
    this.taken += 1;
    if (this.taken > this.budget) throw new Exhausted();
    const top = this.callStack[this.callStack.length - 1];
    if (top !== undefined) top.line = stmt.pos.line;
    if (this.steps.length < this.maxSteps) {
      this.steps.push({
        index: this.steps.length,
        line: stmt.pos.line,
        label,
        stack: this.snapshotStack(stmt.pos.line),
        outputLines: this.output.length,
      });
    }
  }

  private execBlock(body: ReadonlyArray<Stmt>, scope: Scope): void {
    for (const stmt of body) this.exec(stmt, scope);
  }

  private exec(stmt: Stmt, scope: Scope): void {
    switch (stmt.kind) {
      case 'expr':
        this.tick(stmt, describeExpr(stmt.expr));
        this.eval(stmt.expr, scope);
        return;

      case 'assign': {
        this.tick(stmt, describeAssign(stmt));
        let value = this.eval(stmt.value, scope);
        if (stmt.op !== undefined) {
          const current = this.eval(stmt.target, scope);
          value = this.binary(stmt.op.slice(0, 1), current, value, stmt.pos);
        }
        this.assign(stmt.target, value, scope);
        return;
      }

      case 'if': {
        this.tick(stmt, 'check the condition');
        for (const branch of stmt.branches) {
          if (truthy(this.eval(branch.test, scope))) {
            this.execBlock(branch.body, scope);
            return;
          }
        }
        this.execBlock(stmt.orelse, scope);
        return;
      }

      case 'while': {
        for (;;) {
          this.tick(stmt, 'check the loop condition');
          if (!truthy(this.eval(stmt.test, scope))) return;
          try {
            this.execBlock(stmt.body, scope);
          } catch (err) {
            if (err instanceof BreakSignal) return;
            if (!(err instanceof ContinueSignal)) throw err;
          }
        }
      }

      case 'for': {
        this.tick(stmt, `start the loop over ${describeExpr(stmt.iter)}`);
        const iterable = this.eval(stmt.iter, scope);
        const items = this.iterate(iterable, stmt.pos);
        for (const item of items) {
          this.tick(stmt, `${stmt.name} = ${repr(item, 1)}`);
          scope.set(stmt.name, item);
          try {
            this.execBlock(stmt.body, scope);
          } catch (err) {
            if (err instanceof BreakSignal) return;
            if (!(err instanceof ContinueSignal)) throw err;
          }
        }
        return;
      }

      case 'def':
        this.tick(stmt, `define ${stmt.name}`);
        scope.declare(stmt.name, {
          t: 'fn',
          name: stmt.name,
          params: stmt.params,
          body: stmt.body,
          closure: scope,
        });
        return;

      case 'class': {
        this.tick(stmt, `define class ${stmt.name}`);
        let base: Extract<Value, { t: 'class' }> | null = null;
        if (stmt.base !== null) {
          const found = scope.get(stmt.base);
          if (found === undefined || found.t !== 'class') {
            throw new OdyError(
              `There is no class called ${stmt.base} to inherit from.`,
              stmt.pos,
              'Define the parent class above this one, or check the spelling.',
            );
          }
          base = found;
        }
        const methods = new Map<string, Extract<Value, { t: 'fn' }>>();
        for (const m of stmt.methods) {
          methods.set(m.name, {
            t: 'fn',
            name: m.name,
            params: m.params,
            body: m.body,
            closure: scope,
          });
        }
        scope.declare(stmt.name, { t: 'class', name: stmt.name, methods, base });
        return;
      }

      case 'return':
        this.tick(stmt, 'return');
        throw new ReturnSignal(stmt.value === null ? NONE : this.eval(stmt.value, scope));

      case 'break':
        this.tick(stmt, 'break out of the loop');
        throw new BreakSignal();

      case 'continue':
        this.tick(stmt, 'skip to the next iteration');
        throw new ContinueSignal();

      case 'pass':
        this.tick(stmt, 'do nothing');
        return;

      case 'raise':
        this.tick(stmt, 'raise');
        throw new Raised(this.eval(stmt.value, scope));

      case 'try': {
        this.tick(stmt, 'try');
        try {
          this.execBlock(stmt.body, scope);
        } catch (err) {
          if (err instanceof Raised) {
            if (stmt.name !== null) scope.set(stmt.name, err.value);
            this.execBlock(stmt.handler, scope);
            return;
          }
          if (err instanceof OdyError) {
            if (stmt.name !== null) scope.set(stmt.name, str(err.odyMessage));
            this.execBlock(stmt.handler, scope);
            return;
          }
          throw err;
        }
        return;
      }
    }
  }

  private assign(target: Expr, value: Value, scope: Scope): void {
    if (target.kind === 'name') {
      scope.set(target.name, value);
      return;
    }
    if (target.kind === 'index') {
      const container = this.eval(target.target, scope);
      const key = this.eval(target.key, scope);
      if (container.t === 'list') {
        if (key.t !== 'num') {
          throw new OdyError(
            `A list position must be a number, not ${typeName(key)}.`,
            target.pos,
            'Use a whole number, counting from 0.',
          );
        }
        const i = key.v < 0 ? container.v.length + key.v : key.v;
        if (!Number.isInteger(i) || i < 0 || i >= container.v.length) {
          throw new OdyError(
            `Position ${repr(key)} is outside this list, which holds ${String(container.v.length)} item(s).`,
            target.pos,
            'Positions run from 0 to one less than the length. Use `append` to add a new item.',
          );
        }
        container.v[i] = value;
        return;
      }
      if (container.t === 'dict') {
        container.v.set(keyOf(key), value);
        return;
      }
      throw new OdyError(
        `${typeName(container)} values cannot be changed by position.`,
        target.pos,
        'Only lists and dictionaries support this.',
      );
    }
    if (target.kind === 'attr') {
      const obj = this.eval(target.target, scope);
      if (obj.t !== 'object') {
        throw new OdyError(
          `Only objects have attributes you can set, and this is ${typeName(obj)}.`,
          target.pos,
          'Check what the value on the left of the dot actually is.',
        );
      }
      obj.fields.set(target.name, value);
      return;
    }
    throw new OdyError('This cannot be assigned to.', target.pos, 'Assign to a name instead.');
  }

  private iterate(v: Value, pos: Pos): ReadonlyArray<Value> {
    if (v.t === 'list') return [...v.v];
    if (v.t === 'str') return [...v.v].map((c) => str(c));
    if (v.t === 'dict') return [...v.v.keys()].map((k) => str(k));
    throw new OdyError(
      `${typeName(v)} is not something you can loop over.`,
      pos,
      'Loop over a list, some text, a dictionary, or `range(n)`.',
    );
  }

  /* -------------------------------------------------------------- evaluate */

  private eval(expr: Expr, scope: Scope): Value {
    switch (expr.kind) {
      case 'num':
        return num(expr.value);
      case 'str':
        return str(expr.value);
      case 'bool':
        return bool(expr.value);
      case 'none':
        return NONE;

      case 'name': {
        const v = scope.get(expr.name);
        if (v !== undefined) return v;
        const builtin = BUILTIN_NAMES.has(expr.name)
          ? ({ t: 'builtin', name: expr.name, arity: BUILTIN_NAMES.get(expr.name) } as Value)
          : undefined;
        if (builtin !== undefined) return builtin;
        throw new OdyError(
          `There is no variable called ${expr.name}.`,
          expr.pos,
          'Check the spelling, or give it a value before this line.',
        );
      }

      case 'list':
        return { t: 'list', v: expr.items.map((e) => this.eval(e, scope)) };

      case 'dict': {
        const map = new Map<string, Value>();
        for (const [k, v] of expr.entries) map.set(keyOf(this.eval(k, scope)), this.eval(v, scope));
        return { t: 'dict', v: map };
      }

      case 'unary': {
        const v = this.eval(expr.operand, scope);
        if (expr.op === 'not') return bool(!truthy(v));
        if (v.t !== 'num') {
          throw new OdyError(
            `Cannot negate ${typeName(v)}.`,
            expr.pos,
            'The minus sign in front of a value only works on numbers.',
          );
        }
        return num(-v.v);
      }

      case 'binary': {
        if (expr.op === 'and') {
          const left = this.eval(expr.left, scope);
          return truthy(left) ? this.eval(expr.right, scope) : left;
        }
        if (expr.op === 'or') {
          const left = this.eval(expr.left, scope);
          return truthy(left) ? left : this.eval(expr.right, scope);
        }
        return this.binary(
          expr.op,
          this.eval(expr.left, scope),
          this.eval(expr.right, scope),
          expr.pos,
        );
      }

      case 'index': {
        const target = this.eval(expr.target, scope);
        const key = this.eval(expr.key, scope);
        if (target.t === 'list' || target.t === 'str') {
          const len = target.t === 'list' ? target.v.length : target.v.length;
          if (key.t !== 'num') {
            throw new OdyError(
              `A position must be a number, not ${typeName(key)}.`,
              expr.pos,
              'Use a whole number, counting from 0.',
            );
          }
          const i = key.v < 0 ? len + key.v : key.v;
          if (!Number.isInteger(i) || i < 0 || i >= len) {
            throw new OdyError(
              `Position ${repr(key)} is outside this ${typeName(target)}, which holds ${String(len)} item(s).`,
              expr.pos,
              'Positions run from 0 to one less than the length.',
            );
          }
          return target.t === 'list' ? (target.v[i] ?? NONE) : str(target.v[i] ?? '');
        }
        if (target.t === 'dict') {
          const k = keyOf(key);
          const found = target.v.get(k);
          if (found === undefined) {
            throw new OdyError(
              `This dictionary has no key ${repr(key, 1)}.`,
              expr.pos,
              'Check the key, or use `get` to supply a default.',
            );
          }
          return found;
        }
        throw new OdyError(
          `${typeName(target)} values cannot be looked up by position.`,
          expr.pos,
          'Only lists, text and dictionaries support this.',
        );
      }

      case 'attr': {
        const target = this.eval(expr.target, scope);
        if (target.t === 'object') {
          const field = target.fields.get(expr.name);
          if (field !== undefined) return field;
          const method = findMethod(target.cls, expr.name);
          if (method !== undefined) return { ...method, self: target };
          throw new OdyError(
            `${target.cls.name} objects have no ${expr.name}.`,
            expr.pos,
            `Check the spelling, or set it in \`__init__\` with \`self.${expr.name} = …\`.`,
          );
        }
        return { t: 'builtin', name: `${target.t}.${expr.name}`, arity: [0, 3] };
      }

      case 'call':
        return this.call(expr, scope);
    }
  }

  private binary(op: string, a: Value, b: Value, pos: Pos): Value {
    switch (op) {
      case '==':
        return bool(equal(a, b));
      case '!=':
        return bool(!equal(a, b));
      case 'in': {
        if (b.t === 'list') return bool(b.v.some((x) => equal(x, a)));
        if (b.t === 'dict') return bool(b.v.has(keyOf(a)));
        if (b.t === 'str' && a.t === 'str') return bool(b.v.includes(a.v));
        throw new OdyError(
          `Cannot look for something inside ${typeName(b)}.`,
          pos,
          '`in` works with lists, dictionaries and text.',
        );
      }
      default:
        break;
    }

    if (op === '+' && a.t === 'str' && b.t === 'str') return str(a.v + b.v);
    if (op === '+' && a.t === 'list' && b.t === 'list') return { t: 'list', v: [...a.v, ...b.v] };
    if (op === '*' && a.t === 'str' && b.t === 'num') return str(a.v.repeat(Math.max(0, b.v)));

    if (op === '+' && ((a.t === 'str') !== (b.t === 'str'))) {
      throw new OdyError(
        `Cannot add ${typeName(a)} to ${typeName(b)}.`,
        pos,
        'Text and numbers do not add together. Wrap the number in `str(...)` to join them as text.',
      );
    }

    if (a.t !== 'num' || b.t !== 'num') {
      throw new OdyError(
        `Cannot use ${op} between ${typeName(a)} and ${typeName(b)}.`,
        pos,
        'Check the types of both sides. Printing them is the fastest way to find out.',
      );
    }

    switch (op) {
      case '+':
        return num(a.v + b.v);
      case '-':
        return num(a.v - b.v);
      case '*':
        return num(a.v * b.v);
      case '/':
        if (b.v === 0) {
          throw new OdyError(
            'Division by zero.',
            pos,
            'Check the divisor is not zero before dividing — an `if` is usually enough.',
          );
        }
        return num(a.v / b.v);
      case '//':
        if (b.v === 0) {
          throw new OdyError('Division by zero.', pos, 'Check the divisor is not zero.');
        }
        return num(Math.floor(a.v / b.v));
      case '%':
        if (b.v === 0) {
          throw new OdyError('Division by zero.', pos, 'Check the divisor is not zero.');
        }
        return num(((a.v % b.v) + b.v) % b.v);
      case '<':
        return bool(a.v < b.v);
      case '>':
        return bool(a.v > b.v);
      case '<=':
        return bool(a.v <= b.v);
      case '>=':
        return bool(a.v >= b.v);
      default:
        throw new OdyError(`Unknown operator ${op}.`, pos, 'Check for a typo.');
    }
  }

  private call(expr: Extract<Expr, { kind: 'call' }>, scope: Scope): Value {
    const args = expr.args.map((a) => this.eval(a, scope));

    // A method call on a built-in type: `items.append(3)`, `text.upper()`.
    if (expr.callee.kind === 'attr') {
      const target = this.eval(expr.callee.target, scope);
      if (target.t !== 'object') {
        return this.builtinMethod(target, expr.callee.name, args, expr.pos);
      }
    }

    const callee = this.eval(expr.callee, scope);

    if (callee.t === 'builtin') return this.builtin(callee.name, args, expr.pos);

    if (callee.t === 'class') {
      const obj: Value = { t: 'object', cls: callee, fields: new Map() };
      const init = findMethod(callee, '__init__');
      if (init !== undefined) this.invoke({ ...init, self: obj }, args, expr.pos);
      return obj;
    }

    if (callee.t !== 'fn') {
      throw new OdyError(
        `${typeName(callee)} is not something you can call.`,
        expr.pos,
        'Only functions and classes can be called with brackets.',
      );
    }
    return this.invoke(callee, args, expr.pos);
  }

  private invoke(fn: Extract<Value, { t: 'fn' }>, args: ReadonlyArray<Value>, pos: Pos): Value {
    const params = fn.self === undefined ? fn.params : fn.params.slice(1);
    if (args.length !== params.length) {
      throw new OdyError(
        `${fn.name} takes ${String(params.length)} argument(s) but was given ${String(args.length)}.`,
        pos,
        `Call it as ${fn.name}(${params.join(', ')}).`,
      );
    }
    if (this.callStack.length > 120) {
      throw new OdyError(
        'This function called itself too many times.',
        pos,
        'A recursive function needs a base case that returns without calling itself again.',
      );
    }

    const local = new Scope(fn.closure);
    if (fn.self !== undefined) local.declare(fn.params[0] ?? 'self', fn.self);
    params.forEach((p, i) => {
      local.declare(p, args[i] ?? NONE);
    });

    this.callStack.push({ fn: fn.name, line: pos.line, scope: local });
    try {
      this.execBlock(fn.body, local);
      return NONE;
    } catch (err) {
      if (err instanceof ReturnSignal) return err.value;
      // The stack has to be read here, not at the top level: `finally` pops this frame on the
      // way out, so by the time `run` catches the error the frames it happened in are gone.
      if (err instanceof OdyError) err.raisedIn ??= this.snapshotStack(err.pos.line);
      throw err;
    } finally {
      this.callStack.pop();
    }
  }

  private builtin(name: string, args: ReadonlyArray<Value>, pos: Pos): Value {
    const a0 = args[0];
    switch (name) {
      case 'print': {
        this.output.push(args.map((a) => repr(a)).join(' '));
        return NONE;
      }
      case 'len': {
        if (a0 === undefined) throw new OdyError('len needs one value.', pos, 'Write len(x).');
        if (a0.t === 'list') return num(a0.v.length);
        if (a0.t === 'str') return num(a0.v.length);
        if (a0.t === 'dict') return num(a0.v.size);
        throw new OdyError(
          `${typeName(a0)} has no length.`,
          pos,
          'len works on lists, text and dictionaries.',
        );
      }
      case 'range': {
        const nums = args.map((a) => {
          if (a.t !== 'num') {
            throw new OdyError('range needs numbers.', pos, 'Write range(5) or range(1, 5).');
          }
          return a.v;
        });
        const [p, q, r] = nums;
        const start = q === undefined ? 0 : (p ?? 0);
        const stop = q === undefined ? (p ?? 0) : q;
        const stepBy = r ?? 1;
        if (stepBy === 0) throw new OdyError('range step cannot be 0.', pos, 'Use 1 or -1.');
        const out: Value[] = [];
        for (let i = start; stepBy > 0 ? i < stop : i > stop; i += stepBy) {
          out.push(num(i));
          if (out.length > 100_000) {
            throw new OdyError(
              'That range is too large for a lesson.',
              pos,
              'Use a smaller range — under 100,000 values.',
            );
          }
        }
        return { t: 'list', v: out };
      }
      case 'str':
        return str(a0 === undefined ? '' : repr(a0));
      case 'int': {
        if (a0 === undefined) return num(0);
        if (a0.t === 'num') return num(Math.trunc(a0.v));
        if (a0.t === 'str') {
          const n = Number(a0.v.trim());
          if (Number.isNaN(n)) {
            throw new OdyError(
              `"${a0.v}" is not a number.`,
              pos,
              'int() only converts text that looks like a number.',
            );
          }
          return num(Math.trunc(n));
        }
        if (a0.t === 'bool') return num(a0.v ? 1 : 0);
        throw new OdyError(`Cannot convert ${typeName(a0)} to a number.`, pos, 'Check the value.');
      }
      case 'float': {
        if (a0 !== undefined && a0.t === 'str') {
          const n = Number(a0.v.trim());
          if (Number.isNaN(n)) {
            throw new OdyError(`"${a0.v}" is not a number.`, pos, 'Check the text.');
          }
          return num(n);
        }
        if (a0 !== undefined && a0.t === 'num') return a0;
        throw new OdyError('float needs a number or numeric text.', pos, 'Check the value.');
      }
      case 'bool':
        return bool(a0 !== undefined && truthy(a0));
      case 'abs':
        if (a0?.t !== 'num') throw new OdyError('abs needs a number.', pos, 'Write abs(-3).');
        return num(Math.abs(a0.v));
      case 'min':
      case 'max': {
        const values = a0?.t === 'list' ? a0.v : args;
        const nums = values.map((v) => {
          if (v.t !== 'num') throw new OdyError(`${name} needs numbers.`, pos, 'Check the values.');
          return v.v;
        });
        if (nums.length === 0) {
          throw new OdyError(`${name} needs at least one value.`, pos, 'Pass a non-empty list.');
        }
        return num(name === 'min' ? Math.min(...nums) : Math.max(...nums));
      }
      case 'sum': {
        if (a0?.t !== 'list') throw new OdyError('sum needs a list.', pos, 'Write sum([1, 2, 3]).');
        let total = 0;
        for (const v of a0.v) {
          if (v.t !== 'num') {
            throw new OdyError(
              `sum only adds numbers, and this list holds ${typeName(v)}.`,
              pos,
              'Filter the list first, or convert the values.',
            );
          }
          total += v.v;
        }
        return num(total);
      }
      case 'sorted': {
        if (a0?.t !== 'list') throw new OdyError('sorted needs a list.', pos, 'Pass a list.');
        const copy = [...a0.v];
        copy.sort((x, y) => {
          if (x.t === 'num' && y.t === 'num') return x.v - y.v;
          return repr(x, 1).localeCompare(repr(y, 1));
        });
        return { t: 'list', v: copy };
      }
      case 'input': {
        const line = this.stdin[this.stdinAt];
        this.stdinAt += 1;
        if (line === undefined) {
          throw new OdyError(
            'The program asked for input, but there is none left.',
            pos,
            'Add another line to the Input box beside the editor.',
          );
        }
        return str(line);
      }
      case 'type':
        return str(a0 === undefined ? 'None' : typeName(a0));
      default:
        throw new OdyError(
          `Ody has no function called ${name}.`,
          pos,
          `Available: ${[...BUILTIN_NAMES.keys()].join(', ')}.`,
        );
    }
  }

  private builtinMethod(
    target: Value,
    name: string,
    args: ReadonlyArray<Value>,
    pos: Pos,
  ): Value {
    const a0 = args[0];
    if (target.t === 'list') {
      switch (name) {
        case 'append':
          if (a0 === undefined) throw new OdyError('append needs a value.', pos, 'append(x).');
          target.v.push(a0);
          return NONE;
        case 'pop': {
          if (target.v.length === 0) {
            throw new OdyError(
              'Cannot pop from an empty list.',
              pos,
              'Check the length before popping.',
            );
          }
          return target.v.pop() ?? NONE;
        }
        case 'insert': {
          const [i, v] = args;
          if (i?.t !== 'num' || v === undefined) {
            throw new OdyError('insert needs a position and a value.', pos, 'insert(0, x).');
          }
          target.v.splice(i.v, 0, v);
          return NONE;
        }
        case 'remove': {
          if (a0 === undefined) throw new OdyError('remove needs a value.', pos, 'remove(x).');
          const i = target.v.findIndex((x) => equal(x, a0));
          if (i === -1) {
            throw new OdyError(
              `${repr(a0, 1)} is not in this list.`,
              pos,
              'Check with `in` before removing.',
            );
          }
          target.v.splice(i, 1);
          return NONE;
        }
        case 'index': {
          if (a0 === undefined) throw new OdyError('index needs a value.', pos, 'index(x).');
          const i = target.v.findIndex((x) => equal(x, a0));
          if (i === -1) {
            throw new OdyError(`${repr(a0, 1)} is not in this list.`, pos, 'Check with `in` first.');
          }
          return num(i);
        }
        case 'reverse':
          target.v.reverse();
          return NONE;
        default:
          break;
      }
    }
    if (target.t === 'str') {
      switch (name) {
        case 'upper':
          return str(target.v.toUpperCase());
        case 'lower':
          return str(target.v.toLowerCase());
        case 'strip':
          return str(target.v.trim());
        case 'split': {
          const sep = a0?.t === 'str' ? a0.v : ' ';
          return { t: 'list', v: target.v.split(sep).map((p) => str(p)) };
        }
        case 'join': {
          if (a0?.t !== 'list') throw new OdyError('join needs a list.', pos, 'sep.join(items).');
          return str(a0.v.map((x) => repr(x)).join(target.v));
        }
        case 'startswith':
          return bool(a0?.t === 'str' && target.v.startsWith(a0.v));
        case 'replace': {
          const [from, to] = args;
          if (from?.t !== 'str' || to?.t !== 'str') {
            throw new OdyError('replace needs two pieces of text.', pos, 'replace("a", "b").');
          }
          return str(target.v.split(from.v).join(to.v));
        }
        default:
          break;
      }
    }
    if (target.t === 'dict') {
      switch (name) {
        case 'keys':
          return { t: 'list', v: [...target.v.keys()].map((k) => str(k)) };
        case 'values':
          return { t: 'list', v: [...target.v.values()] };
        case 'get': {
          const found = a0 === undefined ? undefined : target.v.get(keyOf(a0));
          return found ?? args[1] ?? NONE;
        }
        default:
          break;
      }
    }
    throw new OdyError(
      `${typeName(target)} has no method called ${name}.`,
      pos,
      'Check the spelling, or the type of the value before the dot.',
    );
  }
}

function findMethod(
  cls: Extract<Value, { t: 'class' }>,
  name: string,
): Extract<Value, { t: 'fn' }> | undefined {
  return cls.methods.get(name) ?? (cls.base === null ? undefined : findMethod(cls.base, name));
}

const BUILTIN_NAMES = new Map<string, readonly [number, number]>([
  ['print', [0, 9]],
  ['len', [1, 1]],
  ['range', [1, 3]],
  ['str', [1, 1]],
  ['int', [1, 1]],
  ['float', [1, 1]],
  ['bool', [1, 1]],
  ['abs', [1, 1]],
  ['min', [1, 9]],
  ['max', [1, 9]],
  ['sum', [1, 1]],
  ['sorted', [1, 1]],
  ['input', [0, 1]],
  ['type', [1, 1]],
]);

export const BUILTINS: ReadonlyArray<string> = [...BUILTIN_NAMES.keys()];

function describeExpr(e: Expr): string {
  if (e.kind === 'call' && e.callee.kind === 'name') return `call ${e.callee.name}`;
  if (e.kind === 'call' && e.callee.kind === 'attr') return `call ${e.callee.name}`;
  return 'evaluate an expression';
}

function describeAssign(s: Extract<Stmt, { kind: 'assign' }>): string {
  const name =
    s.target.kind === 'name'
      ? s.target.name
      : s.target.kind === 'attr'
        ? `.${s.target.name}`
        : 'an item';
  return s.op === undefined ? `set ${name}` : `update ${name} with ${s.op}`;
}
