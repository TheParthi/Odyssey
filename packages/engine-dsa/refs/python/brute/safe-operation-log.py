from typing import Any, List, Optional

def solve(ops: List[Op]) -> str:
    out = []
    for o in ops:
        a, op, b = o.a, o.op, o.b
        if op not in '+-*/%':
            out.append('error: unknown operator ' + op)
            continue
        if op in ('/', '%') and b == 0:
            out.append('error: division by zero')
            continue
        if op == '+':
            value = a + b
        elif op == '-':
            value = a - b
        elif op == '*':
            value = a * b
        elif op == '/':
            value = abs(a) // abs(b) * (1 if (a >= 0) == (b >= 0) else -1)
        else:
            value = abs(a) % abs(b) * (1 if a >= 0 else -1)
        if abs(value) > 1000000000:
            out.append('error: result out of range')
            continue
        out.append(str(value))
    return '\n'.join(out)
