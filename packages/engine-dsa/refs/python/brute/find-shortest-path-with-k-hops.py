import sys
from typing import List


def solve(n: int, edges: List[List[int]], s: int, d: int, k: int) -> int:
    sys.setrecursionlimit(10000)
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
        adj[v].append((u, w))
    on_path = [False] * n
    weights = []
    best = [-1]

    def explore(node):
        if node == d:
            total = sum(sorted(weights, reverse=True)[k:])
            if best[0] == -1 or total < best[0]:
                best[0] = total
            return
        on_path[node] = True
        for nxt, w in adj[node]:
            if not on_path[nxt]:
                weights.append(w)
                explore(nxt)
                weights.pop()
        on_path[node] = False

    explore(s)
    return best[0]
