from collections import deque
from typing import List


def solve(n: int, edges: List[List[int]], queries: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    par = [-2] * n
    depth = [0] * n
    par[0] = -1
    queue = deque([0])
    while queue:
        x = queue.popleft()
        for y in adj[x]:
            if par[y] == -2:
                par[y] = x
                depth[y] = depth[x] + 1
                queue.append(y)

    def lca(a, b):
        while depth[a] > depth[b]:
            a = par[a]
        while depth[b] > depth[a]:
            b = par[b]
        while a != b:
            a, b = par[a], par[b]
        return a

    answer = []
    for start, end, node in queries:
        best = lca(start, end)
        for c in (lca(start, node), lca(end, node)):
            if depth[c] > depth[best]:
                best = c
        answer.append(best)
    return answer
