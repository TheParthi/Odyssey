import re
from typing import List

OPS = ['', '+', '-', '*']


def _value(expr: str) -> int:
    total = 0
    for term in re.split(r'(?=[+-])', expr):
        if term == '':
            continue
        sign = -1 if term[0] == '-' else 1
        product = 1
        for f in term.lstrip('+-').split('*'):
            product *= int(f)
        total += sign * product
    return total


def solve(num: str, target: int) -> List[str]:
    out = []
    for code in range(4 ** max(len(num) - 1, 0)):
        expr = ''.join((OPS[(code // 4 ** (g - 1)) % 4] if g > 0 else '') + d for g, d in enumerate(num))
        parts = re.split(r'[+\-*]', expr)
        if any(len(p) > 1 and p[0] == '0' for p in parts):
            continue
        if _value(expr) == target:
            out.append(expr)
    out.sort()
    return out
