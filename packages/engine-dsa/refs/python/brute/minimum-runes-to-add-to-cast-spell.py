from typing import List


def solve(n: int, crystals: List[int], runes: List[List[int]]) -> int:
    adj = [[] for _ in range(n)]
    for u, v in runes:
        adj[u].append(v)
    reach = []
    for u in range(n):
        seen = [False] * n
        seen[u] = True
        stack = [u]
        while stack:
            x = stack.pop()
            for v in adj[x]:
                if not seen[v]:
                    seen[v] = True
                    stack.append(v)
        reach.append(seen)
    lit = [False] * n
    for x in crystals:
        for v in range(n):
            if reach[x][v]:
                lit[v] = True
    added = 0
    for u in range(n):
        if lit[u]:
            continue
        first = True
        for v in range(n):
            if v != u and reach[v][u] and (not reach[u][v] or v < u):
                first = False
                break
        if first:
            added += 1
    return added
