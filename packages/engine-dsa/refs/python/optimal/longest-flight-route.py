from typing import List


def solve(n: int, flights: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(n + 1)]
    indeg = [0] * (n + 1)
    for u, v in flights:
        adj[u].append(v)
        indeg[v] += 1
    order = [c for c in range(1, n + 1) if indeg[c] == 0]
    for u in order:
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                order.append(v)
    ln = [0] * (n + 1)
    ln[n] = 1
    for u in reversed(order):
        for v in adj[u]:
            if ln[v] > 0 and ln[v] + 1 > ln[u]:
                ln[u] = ln[v] + 1
    if ln[1] == 0:
        return []
    route = [1]
    city = 1
    while city != n:
        nxt = n + 1
        for v in adj[city]:
            if ln[v] == ln[city] - 1 and v < nxt:
                nxt = v
        route.append(nxt)
        city = nxt
    return route
