import sys
from typing import List


def solve(n: int, edges: List[List[int]], source: int, destination: int) -> bool:
    sys.setrecursionlimit(10000)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    on_path = [False] * n

    def walk(x):
        if not adj[x]:
            return x == destination
        if on_path[x]:
            return False
        on_path[x] = True
        for y in adj[x]:
            if not walk(y):
                return False
        on_path[x] = False
        return True

    return walk(source)
