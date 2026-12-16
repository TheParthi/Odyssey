from typing import List


def solve(k: int, edges: List[List[int]]) -> int:
    n = len(edges) + 1
    adj = [[] for _ in range(n + 1)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    parent = [0] * (n + 1)
    depth = [0] * (n + 1)
    order = [1]
    i = 0
    while i < len(order):
        c = order[i]
        i += 1
        for w in adj[c]:
            if w != parent[c]:
                parent[w] = c
                depth[w] = depth[c] + 1
                order.append(w)
    size = [1] * (n + 1)
    for i in range(n - 1, 0, -1):
        size[parent[order[i]]] += size[order[i]]
    gain = sorted((depth[c] - (size[c] - 1) for c in range(1, n + 1)), reverse=True)
    return sum(gain[:k])
