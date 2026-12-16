from typing import Any, List, Optional

def solve(edges: List[List[int]], queries: List[List[int]]) -> List[int]:
    n = len(edges) + 1
    adj = [[] for _ in range(n + 1)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    parent = [0] * (n + 1)
    order = [1]
    k = 0
    while k < len(order):
        for c in adj[order[k]]:
            if c != parent[order[k]]:
                parent[c] = order[k]
                order.append(c)
        k += 1
    ans = []
    for qx, qy in queries:
        lx = ly = 0
        for v in range(2, n + 1):
            if len(adj[v]) == 1:
                w = v
                while w != 0:
                    if w == qx:
                        lx += 1
                    if w == qy:
                        ly += 1
                    w = parent[w]
        ans.append(lx * ly)
    return ans
