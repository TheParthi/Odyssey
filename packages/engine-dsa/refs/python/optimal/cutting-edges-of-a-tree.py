from typing import List


def solve(n: int, edges: List[List[int]]) -> int:
    if n % 2 == 1:
        return -1
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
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
    size = [1] * n
    cuts = 0
    for k in range(n - 1, 0, -1):
        x = order[k]
        size[parent[x]] += size[x]
        if size[x] % 2 == 0:
            cuts += 1
    return cuts
