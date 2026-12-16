from typing import List


def solve(n: int, k: int, edges: List[List[int]]) -> int:
    adj = [[] for _ in range(n)]
    for u, w in edges:
        adj[u].append(w)
        adj[w].append(u)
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
    cnt = [[0] * (k + 1) for _ in range(n)]
    pairs = 0
    for h in range(n - 1, -1, -1):
        v = order[h]
        cv = cnt[v]
        cv[0] = 1
        for c in adj[v]:
            if c == parent[v]:
                continue
            cc = cnt[c]
            for d in range(k):
                pairs += cc[d] * cv[k - 1 - d]
            for d in range(k):
                cv[d + 1] += cc[d]
    return pairs
