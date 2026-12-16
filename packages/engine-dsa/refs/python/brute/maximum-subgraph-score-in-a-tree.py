import sys
from typing import List


def solve(n: int, edges: List[List[int]], good: List[int]) -> List[int]:
    sys.setrecursionlimit(10000 + 4 * n)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)

    def grow(x, frm):
        score = 1 if good[x] == 1 else -1
        for y in adj[x]:
            if y != frm:
                score += max(0, grow(y, x))
        return score

    return [grow(r, -1) for r in range(n)]
