from typing import List


def solve(n: int, k: int, edges: List[List[int]]) -> int:
    adj: List[List[int]] = [[] for _ in range(n)]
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
    hi = n // (k + 1)
    for x in range(hi, 1, -1):
        sz = [1] * n
        pieces = 0
        for i in range(n - 1, -1, -1):
            v = order[i]
            if sz[v] >= x:
                pieces += 1
            elif i > 0:
                sz[parent[v]] += sz[v]
        if pieces >= k + 1:
            return x
    return 1
