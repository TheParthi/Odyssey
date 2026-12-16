from typing import Any, List, Optional


def solve(colors: List[int], edges: List[List[int]]) -> int:
    n = len(colors)
    adj = [[] for _ in range(n)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    parent = [-1] * n
    order = [0]
    h = 0
    while h < len(order):
        x = order[h]
        h += 1
        for y in adj[x]:
            if y != parent[x]:
                parent[y] = x
                order.append(y)
    best = 0
    for v in range(n):
        stack = [v]
        count = 0
        ok = True
        while stack:
            x = stack.pop()
            count += 1
            if colors[x] != colors[v]:
                ok = False
            for y in adj[x]:
                if y != parent[x]:
                    stack.append(y)
        if ok and count > best:
            best = count
    return best
