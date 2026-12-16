from typing import Any, List, Optional

def _ceil_log2(n):
    bits = 0
    while (1 << bits) < n:
        bits += 1
    return bits

def _fits(t, n, budget):
    if t == 'LINEAR':
        return n <= budget
    if t == 'QUADRATIC':
        return n * n <= budget
    if t == 'CUBIC':
        return n * n * n <= budget
    if t == 'EXPONENTIAL':
        return n < 63 and (1 << n) <= budget
    if t == 'NLOGN':
        return n * _ceil_log2(n) <= budget
    f = 1
    for k in range(2, n + 1):
        f *= k
        if f > budget:
            return False
    return f <= budget

def solve(queries: List[Query]) -> List[int]:
    out = []
    for q in queries:
        t, budget = q.op, q.a1
        lo, hi, best = 0, min(1000000000, budget + 1), -1
        while lo <= hi:
            mid = (lo + hi) // 2
            if _fits(t, mid, budget):
                best = mid
                lo = mid + 1
            else:
                hi = mid - 1
        out.append(best)
    return out
