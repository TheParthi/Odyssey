from typing import List


def solve(m: int, a: List[int], edges: List[List[int]]) -> int:
    n = len(a)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    parent = [-1] * n
    order = [0]
    k = 0
    while k < len(order):
        u = order[k]
        k += 1
        for v in adj[u]:
            if v != parent[u]:
                parent[v] = u
                order.append(v)
    count = 0
    for leaf in range(1, n):
        if len(adj[leaf]) != 1:
            continue
        run = 0
        worst = 0
        v = leaf
        while v != -1:
            run = run + 1 if a[v] == 1 else 0
            worst = max(worst, run)
            v = parent[v]
        if worst <= m:
            count += 1
    return count
