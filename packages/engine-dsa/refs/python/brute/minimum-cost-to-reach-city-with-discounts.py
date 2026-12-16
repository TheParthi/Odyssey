import sys
from typing import List


def solve(n: int, highways: List[List[int]], discounts: int) -> int:
    sys.setrecursionlimit(10000)
    adj = [[] for _ in range(n)]
    for a, b, t in highways:
        adj[a].append((b, t))
        adj[b].append((a, t))
    seen = [False] * n
    tolls = []
    best = [-1]

    def walk(city):
        if city == n - 1:
            srt = sorted(tolls, reverse=True)
            cost = sum(t // 2 if i < discounts else t for i, t in enumerate(srt))
            if best[0] == -1 or cost < best[0]:
                best[0] = cost
            return
        seen[city] = True
        for nxt, toll in adj[city]:
            if not seen[nxt]:
                tolls.append(toll)
                walk(nxt)
                tolls.pop()
        seen[city] = False

    walk(0)
    return best[0]
