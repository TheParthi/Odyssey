from typing import Any, List, Optional

PREC = {'+': 1, '-': 1, '*': 2, '/': 2, '^': 3}


def solve(s: str) -> str:
    def pops_first(top, ch):
        pt, pc = PREC.get(top, 0), PREC.get(ch, 0)
        return pt > pc or (pt == pc and ch != '^')

    stack, out = [], []
    for ch in s:
        if 'a' <= ch <= 'z':
            out.append(ch)
        elif ch == '(':
            stack.append(ch)
        elif ch == ')':
            while stack[-1] != '(':
                out.append(stack.pop())
            stack.pop()
        else:
            while stack and pops_first(stack[-1], ch):
                out.append(stack.pop())
            stack.append(ch)
    while stack:
        out.append(stack.pop())
    return ''.join(out)
