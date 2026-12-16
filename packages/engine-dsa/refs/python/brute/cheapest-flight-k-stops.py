from typing import Any, List, Optional

def solve(n: int, flights: List[List[int]], src: int, dst: int, k: int) -> int:
    adj = [[] for _ in range(n)]
    for u, v, price in flights:
        adj[u].append((v, price))
    on_path = [False] * n
    best = float('inf')

    def fly(city, cost, used):
        nonlocal best
        if city == dst:
            best = min(best, cost)
            return
        if used == k + 1:
            return
        on_path[city] = True
        for nxt, price in adj[city]:
            if not on_path[nxt]:
                fly(nxt, cost + price, used + 1)
        on_path[city] = False

    fly(src, 0, 0)
    return -1 if best == float('inf') else best
