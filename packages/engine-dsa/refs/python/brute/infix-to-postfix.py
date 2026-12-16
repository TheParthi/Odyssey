from typing import Any, List, Optional

PREC = {'+': 1, '-': 1, '*': 2, '/': 2, '^': 3}

def _convert(e: str) -> str:
    depth, cut = 0, -1
    for k, ch in enumerate(e):
        if ch == '(':
            depth += 1
        elif ch == ')':
            depth -= 1
        if depth == 0 and ch in PREC:
            if cut < 0 or PREC[ch] < PREC[e[cut]] or (PREC[ch] == PREC[e[cut]] and ch != '^'):
                cut = k
    if cut >= 0:
        return _convert(e[:cut]) + _convert(e[cut + 1:]) + e[cut]
    if e and e[0] == '(':
        return _convert(e[1:-1])
    return e

def solve(s: str) -> str:
    return _convert(s)
