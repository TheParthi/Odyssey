from typing import List


def solve(n: int, flights: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(n + 1)]
    for u, v in flights:
        adj[u].append(v)
    for lst in adj:
        lst.sort()
    best = [[]]
    route = [1]

    def explore(city: int) -> None:
        if city == n:
            if len(route) > len(best[0]):
                best[0] = route[:]
            return
        for nxt in adj[city]:
            route.append(nxt)
            explore(nxt)
            route.pop()

    explore(1)
    return best[0]
