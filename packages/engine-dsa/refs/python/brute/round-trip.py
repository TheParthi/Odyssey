from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> List[int]:
    for e in range(len(edges)):
        a, b = edges[e]
        adj = [[] for _ in range(n + 1)]
        for k in range(len(edges)):
            if k != e:
                adj[edges[k][0]].append(edges[k][1])
                adj[edges[k][1]].append(edges[k][0])
        dist = [-1] * (n + 1)
        dist[a] = 0
        queue = [a]
        q = 0
        while q < len(queue):
            for w in adj[queue[q]]:
                if dist[w] == -1:
                    dist[w] = dist[queue[q]] + 1
                    queue.append(w)
            q += 1
        if dist[b] != -1:
            trip = [a, b]
            cur = b
            while cur != a:
                cur = min(w for w in adj[cur] if dist[w] == dist[cur] - 1)
                trip.append(cur)
            return trip
    return []
