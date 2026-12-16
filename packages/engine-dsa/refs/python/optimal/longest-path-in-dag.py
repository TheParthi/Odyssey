from typing import Any, List, Optional
from collections import deque
import heapq

def solve(n: int, edges: List[List[int]]) -> int:
    adj = [[] for _ in range(n + 1)]
    indeg = [0] * (n + 1)
    for u, v in edges:
        adj[u].append(v)
        indeg[v] += 1
    dist = [0] * (n + 1)
    queue = [s for s in range(1, n + 1) if indeg[s] == 0]
    head = 0
    answer = 0
    while head < len(queue):
        u = queue[head]
        head += 1
        answer = max(answer, dist[u])
        for v in adj[u]:
            dist[v] = max(dist[v], dist[u] + 1)
            indeg[v] -= 1
            if indeg[v] == 0:
                queue.append(v)
    return answer
