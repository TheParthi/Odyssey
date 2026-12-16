from typing import List


def solve(n: int, flights: List[List[int]]) -> int:
    INF = float('inf')
    best = INF
    for k in range(len(flights)):
        d = [INF] * (n + 1)
        d[1] = 0
        for _ in range(1, n):
            for e in range(len(flights)):
                u, v, w = flights[e]
                price = w // 2 if e == k else w
                if d[u] + price < d[v]:
                    d[v] = d[u] + price
        if d[n] < best:
            best = d[n]
    return best
