from typing import List


def solve(n: int, flights: List[List[int]]) -> int:
    INF = float('inf')
    go = [[] for _ in range(n + 1)]
    back = [[] for _ in range(n + 1)]
    for u, v, w in flights:
        go[u].append((v, w))
        back[v].append((u, w))
    dist = []
    for rnd in range(2):
        adj = go if rnd == 0 else back
        d = [INF] * (n + 1)
        done = [False] * (n + 1)
        d[1 if rnd == 0 else n] = 0
        for _ in range(n):
            x = -1
            for c in range(1, n + 1):
                if not done[c] and d[c] < INF and (x == -1 or d[c] < d[x]):
                    x = c
            if x == -1:
                break
            done[x] = True
            for y, w in adj[x]:
                if d[x] + w < d[y]:
                    d[y] = d[x] + w
        dist.append(d)
    best = INF
    for x, y, w in flights:
        cost = dist[0][x] + w // 2 + dist[1][y]
        if cost < best:
            best = cost
    return best
