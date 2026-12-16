from typing import Any, List, Optional


def solve(f: List[List[int]], g: List[List[int]]) -> List[bool]:
    top = max([t[1] for t in f] + [t[1] for t in g])
    cf = [0] * (top + 1)
    cg = [0] * (top + 1)
    for c, e in f:
        cf[e] += c
    for c, e in g:
        cg[e] += c
    df = top
    while cf[df] == 0:
        df -= 1
    dg = top
    while cg[dg] == 0:
        dg -= 1
    return [df <= dg, df >= dg, df == dg]
