from typing import List


def solve(a: List[int], p: List[int]) -> int:
    n = len(a)
    leaf = [True] * n
    for i in range(1, n):
        leaf[p[i - 1]] = False
    x = 0
    while True:
        t = x + 1
        need = [0] * n
        ok = True
        for u in range(1, n):
            q = p[u - 1]
            need[u] = t if q == 0 else need[q] + max(0, need[q] - a[q])
            if leaf[u] and a[u] < need[u]:
                ok = False
        if not ok:
            break
        x = t
    return a[0] + x
