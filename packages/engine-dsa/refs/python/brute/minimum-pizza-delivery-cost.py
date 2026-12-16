from typing import List


def solve(price: List[int], queries: List[List[int]]) -> List[int]:
    p = list(price)
    n = len(p)
    out = []
    for q in queries:
        if q[0] == 1:
            p[q[1] - 1] = q[2]
        else:
            best = min(p[a - 1] + abs(a - q[1]) for a in range(1, n + 1))
            out.append(best)
    return out
