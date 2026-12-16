from typing import List


def solve(n: int, edges: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    dist = []
    src = 0
    for _ in range(3):
        d = [-1] * n
        d[src] = 0
        q = [src]
        for x in q:
            for y in adj[x]:
                if d[y] == -1:
                    d[y] = d[x] + 1
                    q.append(y)
        dist.append(d)
        src = d.index(max(d))
    return [max(p, q) for p, q in zip(dist[1], dist[2])]
