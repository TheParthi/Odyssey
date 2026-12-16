import re
from typing import List, Union


def flat(part: List[Union[int, str]]) -> int:
    terms = [part[0]]
    for j in range(1, len(part), 2):
        op = part[j]
        x = part[j + 1]
        if op == "*":
            terms[-1] = terms[-1] * x
        elif op == "/":
            a = terms[-1]
            q = abs(a) // abs(x)
            terms[-1] = q if (a >= 0) == (x >= 0) else -q
        elif op == "+":
            terms.append(x)
        else:
            terms.append(-x)
    total = 0
    for term in terms:
        total += term
    return total


def solve(s: str) -> int:
    tokens = re.findall(r"\d+|[-+*/()]", s)
    t = [int(x) if x.isdigit() else x for x in tokens]
    while "(" in t:
        close = t.index(")")
        open_ = close
        while t[open_] != "(":
            open_ -= 1
        inner = flat(t[open_ + 1:close])
        t = t[:open_] + [inner] + t[close + 1:]
    return flat(t)
