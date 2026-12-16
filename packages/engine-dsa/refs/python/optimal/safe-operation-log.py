from typing import List


def _one(o):
    a, b = o.a, o.b
    if o.op == '+':
        v = a + b
    elif o.op == '-':
        v = a - b
    elif o.op == '*':
        v = a * b
    elif o.op in '/%' and len(o.op) == 1:
        if b == 0:
            return 'error: division by zero'
        q = abs(a) // abs(b)
        if (a < 0) != (b < 0):
            q = -q
        v = q if o.op == '/' else a - q * b
    else:
        return 'error: unknown operator ' + o.op
    return 'error: result out of range' if abs(v) > 1_000_000_000 else str(v)


def solve(ops: List[Op]) -> str:
    return '\n'.join(_one(o) for o in ops)
