from typing import List


def solve(n: int, edges: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    on_cycle = [False] * n
    for u, v in edges:
        seen = [False] * n
        seen[u] = True
        stack = [u]
        while stack:
            x = stack.pop()
            for y in adj[x]:
                if not seen[y] and not (x == u and y == v):
                    seen[y] = True
                    stack.append(y)
        if seen[v]:
            on_cycle[u] = True
            on_cycle[v] = True
    dist = []
    for s in range(n):
        level = [-1] * n
        level[s] = 0
        queue = [s]
        head = 0
        while not on_cycle[queue[head]]:
            x = queue[head]
            head += 1
            for y in adj[x]:
                if level[y] == -1:
                    level[y] = level[x] + 1
                    queue.append(y)
        dist.append(level[queue[head]])
    return dist
