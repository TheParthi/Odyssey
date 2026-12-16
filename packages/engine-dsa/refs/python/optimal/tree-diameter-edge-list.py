from collections import deque
from typing import List


def solve(n: int, edges: List[List[int]]) -> int:
    adj = [[] for _ in range(n)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)

    def farthest(start):
        dist = [-1] * n
        dist[start] = 0
        q = deque([start])
        end = start
        while q:
            x = q.popleft()
            if dist[x] > dist[end]:
                end = x
            for y in adj[x]:
                if dist[y] == -1:
                    dist[y] = dist[x] + 1
                    q.append(y)
        return end, dist

    p, _ = farthest(0)
    q, dist = farthest(p)
    return dist[q]
