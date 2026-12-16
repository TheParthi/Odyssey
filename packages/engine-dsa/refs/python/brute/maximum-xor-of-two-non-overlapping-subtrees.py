from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]], values: List[int]) -> int:
    adj = [[] for _ in range(n)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    parent = [-1] * n
    order = [0]
    k = 0
    while k < len(order):
        for v in adj[order[k]]:
            if v != 0 and parent[v] == -1:
                parent[v] = order[k]
                order.append(v)
        k += 1
    total = [0] * n
    for x in range(n):
        a = x
        while a != -1:
            total[a] += values[x]
            a = parent[a]

    def is_above(a, b):
        x = b
        while x != -1:
            if x == a:
                return True
            x = parent[x]
        return False

    best = 0
    for u in range(n):
        for v in range(u + 1, n):
            if not is_above(u, v) and not is_above(v, u):
                best = max(best, total[u] ^ total[v])
    return best
