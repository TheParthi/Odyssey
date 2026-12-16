from collections import deque
from typing import List


def solve(n: int, edges: List[List[int]]) -> str:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)

    def bfs(src):
        d = [-1] * n
        d[src] = 0
        q = deque([src])
        while q:
            x = q.popleft()
            for y in adj[x]:
                if d[y] == -1:
                    d[y] = d[x] + 1
                    q.append(y)
        return d

    d0 = bfs(0)
    a = d0.index(max(d0))
    da = bfs(a)
    D = max(da)
    b = da.index(D)
    db = bfs(b)
    return ''.join('1' if max(x, y) == D else '0' for x, y in zip(da, db))
