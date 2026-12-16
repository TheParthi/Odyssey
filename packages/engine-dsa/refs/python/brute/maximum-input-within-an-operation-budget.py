from typing import Any, List, Optional

def _ceil_log2(n):
    bits = 0
    while (1 << bits) < n:
        bits += 1
    return bits

def _cost(t, n):
    if t == "LINEAR":
        return n
    if t == "QUADRATIC":
        return n * n
    if t == "CUBIC":
        return n * n * n
    if t == "NLOGN":
        return 0 if n <= 1 else n * _ceil_log2(n)
    if t == "EXPONENTIAL":
        return 2 ** n
    f = 1
    for k in range(2, n + 1):
        f *= k
    return f

def solve(queries: List[Query]) -> List[int]:
    out = []
    for q in queries:
        t, budget = q.op, q.a1
        n = 0
        best = -1
        c = _cost(t, n)
        while c <= budget and n <= 1000000000:
            best = n
            n += 1
            c = _cost(t, n)
        out.append(best)
    return out
