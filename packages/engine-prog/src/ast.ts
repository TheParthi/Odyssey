/** The Ody syntax tree. Every node carries `at`, the source offset a fault points to. */

export interface Pos {
  readonly at: number;
  readonly line: number;
}

export type Expr =
  | { readonly kind: 'num'; readonly value: number; readonly pos: Pos }
  | { readonly kind: 'str'; readonly value: string; readonly pos: Pos }
  | { readonly kind: 'bool'; readonly value: boolean; readonly pos: Pos }
  | { readonly kind: 'none'; readonly pos: Pos }
  | { readonly kind: 'name'; readonly name: string; readonly pos: Pos }
  | { readonly kind: 'list'; readonly items: ReadonlyArray<Expr>; readonly pos: Pos }
  | {
      readonly kind: 'dict';
      readonly entries: ReadonlyArray<readonly [Expr, Expr]>;
      readonly pos: Pos;
    }
  | {
      readonly kind: 'unary';
      readonly op: '-' | 'not';
      readonly operand: Expr;
      readonly pos: Pos;
    }
  | {
      readonly kind: 'binary';
      readonly op: string;
      readonly left: Expr;
      readonly right: Expr;
      readonly pos: Pos;
    }
  | {
      readonly kind: 'call';
      readonly callee: Expr;
      readonly args: ReadonlyArray<Expr>;
      readonly pos: Pos;
    }
  | { readonly kind: 'index'; readonly target: Expr; readonly key: Expr; readonly pos: Pos }
  | { readonly kind: 'attr'; readonly target: Expr; readonly name: string; readonly pos: Pos };

export type Stmt =
  | { readonly kind: 'expr'; readonly expr: Expr; readonly pos: Pos }
  | {
      readonly kind: 'assign';
      readonly target: Expr;
      readonly value: Expr;
      /** `+=` and friends. Plain `=` is undefined. */
      readonly op?: string;
      readonly pos: Pos;
    }
  | {
      readonly kind: 'if';
      readonly branches: ReadonlyArray<{ test: Expr; body: ReadonlyArray<Stmt> }>;
      readonly orelse: ReadonlyArray<Stmt>;
      readonly pos: Pos;
    }
  | {
      readonly kind: 'while';
      readonly test: Expr;
      readonly body: ReadonlyArray<Stmt>;
      readonly pos: Pos;
    }
  | {
      readonly kind: 'for';
      readonly name: string;
      readonly iter: Expr;
      readonly body: ReadonlyArray<Stmt>;
      readonly pos: Pos;
    }
  | {
      readonly kind: 'def';
      readonly name: string;
      readonly params: ReadonlyArray<string>;
      readonly body: ReadonlyArray<Stmt>;
      readonly pos: Pos;
    }
  | {
      readonly kind: 'class';
      readonly name: string;
      readonly base: string | null;
      readonly methods: ReadonlyArray<Extract<Stmt, { kind: 'def' }>>;
      readonly pos: Pos;
    }
  | { readonly kind: 'return'; readonly value: Expr | null; readonly pos: Pos }
  | { readonly kind: 'break'; readonly pos: Pos }
  | { readonly kind: 'continue'; readonly pos: Pos }
  | { readonly kind: 'pass'; readonly pos: Pos }
  | { readonly kind: 'raise'; readonly value: Expr; readonly pos: Pos }
  | {
      readonly kind: 'try';
      readonly body: ReadonlyArray<Stmt>;
      /** `except` with no name binds nothing. */
      readonly name: string | null;
      readonly handler: ReadonlyArray<Stmt>;
      readonly pos: Pos;
    };
