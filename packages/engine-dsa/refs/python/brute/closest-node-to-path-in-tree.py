from collections import deque
from typing import List


def solve(n: int, edges: List[List[int]], queries: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    answer = []
    for start, end, node in queries:
        par = [-2] * n
        par[start] = -1
        queue = deque([start])
        while queue:
            x = queue.popleft()
            for y in adj[x]:
                if par[y] == -2:
                    par[y] = x
                    queue.append(y)
        path = [end]
        while path[-1] != start:
            path.append(par[path[-1]])
        dist = [-1] * n
        dist[node] = 0
        queue = deque([node])
        while queue:
            x = queue.popleft()
            for y in adj[x]:
                if dist[y] == -1:
                    dist[y] = dist[x] + 1
                    queue.append(y)
        best = path[0]
        for p in path:
            if dist[p] < dist[best]:
                best = p
        answer.append(best)
    return answer
