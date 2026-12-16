from typing import List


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
    size = [1] * n
    same = [True] * n
    best = 0
    for x in reversed(order):
        if same[x] and size[x] > best:
            best = size[x]
        p = parent[x]
        if p < 0:
            continue
        size[p] += size[x]
        if not same[x] or colors[x] != colors[p]:
            same[p] = False
    return best
