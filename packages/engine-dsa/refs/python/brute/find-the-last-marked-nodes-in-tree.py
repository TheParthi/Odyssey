from collections import deque
from typing import List


def solve(n: int, edges: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    answer = []
    for s in range(n):
        dist = [-1] * n
        dist[s] = 0
        queue = deque([s])
        best = s
        while queue:
            x = queue.popleft()
            if dist[x] > dist[best] or (dist[x] == dist[best] and x < best):
                best = x
            for y in adj[x]:
                if dist[y] == -1:
                    dist[y] = dist[x] + 1
                    queue.append(y)
        answer.append(best)
    return answer
