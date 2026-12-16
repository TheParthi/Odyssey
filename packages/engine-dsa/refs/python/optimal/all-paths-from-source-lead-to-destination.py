import sys
from typing import List


def solve(n: int, edges: List[List[int]], source: int, destination: int) -> bool:
    sys.setrecursionlimit(10000)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    state = [0] * n

    def walk(x):
        if state[x] == 1:
            return False
        if state[x] == 2:
            return True
        if not adj[x]:
            return x == destination
        state[x] = 1
        for y in adj[x]:
            if not walk(y):
                return False
        state[x] = 2
        return True

    return walk(source)
