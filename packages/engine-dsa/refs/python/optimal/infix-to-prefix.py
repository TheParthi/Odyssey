from typing import Any, List, Optional

PREC = {'+': 1, '-': 1, '*': 2, '/': 2}


def solve(s: str) -> str:
    stack, out = [], []
    for ch in reversed(s):
        if 'a' <= ch <= 'z':
            out.append(ch)
        elif ch == ')':
            stack.append(ch)
        elif ch == '(':
            while stack[-1] != ')':
                out.append(stack.pop())
            stack.pop()
        else:
            while stack and PREC.get(stack[-1], 0) > PREC.get(ch, 0):
                out.append(stack.pop())
            stack.append(ch)
    while stack:
        out.append(stack.pop())
    return ''.join(reversed(out))
