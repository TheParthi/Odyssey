from typing import Any, List, Optional

def solve(n: int, flights: List[List[int]], src: int, dst: int, k: int) -> int:
    INF = float('inf')
    cost = [INF] * n
    cost[src] = 0
    for _ in range(k + 1):
        nxt = cost[:]
        for u, v, price in flights:
            if cost[u] + price < nxt[v]:
                nxt[v] = cost[u] + price
        cost = nxt
    return -1 if cost[dst] == INF else cost[dst]
