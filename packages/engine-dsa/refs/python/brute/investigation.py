from typing import List


def solve(n: int, flights: List[List[int]]) -> List[int]:
    INF = float('inf')
    best = INF
    count = 0
    fewest = INF
    most = 0
    seen = [False] * (n + 1)

    def walk(u, cost, used):
        nonlocal best, count, fewest, most
        if u == n:
            if cost < best:
                best = cost
                count = 1
                fewest = used
                most = used
            elif cost == best:
                count += 1
                fewest = min(fewest, used)
                most = max(most, used)
            return
        seen[u] = True
        for a, b, w in flights:
            if a == u and not seen[b]:
                walk(b, cost + w, used + 1)
        seen[u] = False

    walk(1, 0, 0)
    return [best, count % 1000000007, fewest, most]
