import sys
from collections import deque
from typing import Any, List, Optional

sys.setrecursionlimit(10000)

def solve(n: int, edges: List[List[int]]) -> Result:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    seen = [False] * n
    bfs = []
    queue = deque([0])
    seen[0] = True
    while queue:
        u = queue.popleft()
        bfs.append(u)
        for v in adj[u]:
            if not seen[v]:
                seen[v] = True
                queue.append(v)
    dfs = []
    done = [False] * n

    def visit(u):
        done[u] = True
        dfs.append(u)
        for v in adj[u]:
            if not done[v]:
                visit(v)

    visit(0)
    return Result(bfs, dfs)
