import sys
from typing import List


def solve(n: int, roads: List[List[int]], names: List[str], target: List[str]) -> List[int]:
    sys.setrecursionlimit(10000)
    m = len(target)
    adj = [[] for _ in range(n)]
    for a, b in roads:
        adj[a].append(b)
        adj[b].append(a)
    for lst in adj:
        lst.sort()
    cities = list(range(n))
    state = {'best': m + 1, 'path': []}
    path = []

    def walk(cost: int) -> None:
        if len(path) == m:
            if cost < state['best']:
                state['best'] = cost
                state['path'] = path[:]
            return
        choices = cities if not path else adj[path[-1]]
        for c in choices:
            path.append(c)
            walk(cost + (0 if names[c] == target[len(path) - 1] else 1))
            path.pop()

    walk(0)
    return state['path']
