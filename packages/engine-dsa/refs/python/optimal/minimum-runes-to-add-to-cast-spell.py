import sys
from typing import List


def solve(n: int, crystals: List[int], runes: List[List[int]]) -> int:
    sys.setrecursionlimit(10000)
    adj = [[] for _ in range(n)]
    for u, v in runes:
        adj[u].append(v)
    lit = [False] * n
    done = [False] * n
    order = []

    def light(start):
        lit[start] = True
        stack = [start]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if not lit[v]:
                    lit[v] = True
                    stack.append(v)

    def finish(w):
        done[w] = True
        for y in adj[w]:
            if not lit[y] and not done[y]:
                finish(y)
        order.append(w)

    for x in crystals:
        if not lit[x]:
            light(x)
    for x in range(n):
        if not lit[x] and not done[x]:
            finish(x)
    added = 0
    for x in reversed(order):
        if not lit[x]:
            added += 1
            light(x)
    return added
