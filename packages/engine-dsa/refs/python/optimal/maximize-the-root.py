from typing import List


def solve(a: List[int], p: List[int]) -> int:
    n = len(a)
    best = [-1] * n
    for u in range(n - 1, 0, -1):
        f = a[u]
        if best[u] != -1:
            f = min(best[u], (a[u] + best[u]) // 2)
        q = p[u - 1]
        if best[q] == -1 or f < best[q]:
            best[q] = f
    return a[0] + best[0]
