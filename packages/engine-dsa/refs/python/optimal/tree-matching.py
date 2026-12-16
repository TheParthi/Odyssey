from typing import List


def solve(n: int, edges: List[List[int]]) -> int:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    parent = [-1] * n
    order = [0]
    for x in order:
        for y in adj[x]:
            if y != parent[x]:
                parent[y] = x
                order.append(y)
    matched = [False] * n
    count = 0
    for k in range(n - 1, 0, -1):
        x = order[k]
        p = parent[x]
        if not matched[x] and not matched[p]:
            matched[x] = matched[p] = True
            count += 1
    return count
