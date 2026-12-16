from typing import List


def solve(n: int, flights: List[List[int]]) -> List[int]:
    back = [[] for _ in range(n + 1)]
    for u, v in flights:
        back[v].append(u)
    for a, b in flights:
        dist = [-1] * (n + 1)
        dist[a] = 0
        queue = [a]
        for x in queue:
            for w in back[x]:
                if dist[w] == -1:
                    dist[w] = dist[x] + 1
                    queue.append(w)
        if dist[b] != -1:
            trip = [a, b]
            cur = b
            while cur != a:
                cur = min(y for x, y in flights if x == cur and dist[y] == dist[cur] - 1)
                trip.append(cur)
            return trip
    return []
