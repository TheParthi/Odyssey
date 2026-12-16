from typing import List


def solve(n: int, k: int, edges: List[List[int]]) -> int:
    adj = [[] for _ in range(n)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    parent = [-1] * n
    order = [0]
    h = 0
    while h < len(order):
        x = order[h]
        for y in adj[x]:
            if y != parent[x]:
                parent[y] = x
                order.append(y)
        h += 1
    hi, lo = n // (k + 1), 1
    while lo < hi:
        mid = (lo + hi + 1) // 2
        sz = [1] * n
        pieces = 0
        for h in range(n - 1, -1, -1):
            v = order[h]
            if sz[v] >= mid:
                pieces += 1
            elif h > 0:
                sz[parent[v]] += sz[v]
        if pieces >= k + 1:
            lo = mid
        else:
            hi = mid - 1
    return lo
