import sys
from typing import List


def solve(n: int, edges: List[List[int]], start: str, target: str) -> List[int]:
    sys.setrecursionlimit(10000 + 4 * n)
    adj = [[] for _ in range(n)]
    for e, (a, b) in enumerate(edges):
        adj[a].append((b, e))
        adj[b].append((a, e))
    chosen = []

    def odd(x, frm):
        need = 0 if start[x] == target[x] else 1
        for y, e in adj[x]:
            if y != frm:
                sub = odd(y, x)
                if sub == 1:
                    chosen.append(e)
                need ^= sub
        return need

    if odd(0, -1) == 1:
        return [-1]
    return sorted(chosen)
