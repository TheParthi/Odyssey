from typing import Any, List, Optional
from collections import deque

def solve(n: int, edges: List[List[int]]) -> Result:
    def neighbours(u):
        out = []
        for a, b in edges:
            if a == u:
                out.append(b)
            elif b == u:
                out.append(a)
        return out

    seen = [False] * n
    bfs = []
    queue = deque([0])
    seen[0] = True
    while queue:
        u = queue.popleft()
        bfs.append(u)
        for v in neighbours(u):
            if not seen[v]:
                seen[v] = True
                queue.append(v)
    dfs = []
    done = [False] * n

    def visit(u):
        done[u] = True
        dfs.append(u)
        for v in neighbours(u):
            if not done[v]:
                visit(v)

    visit(0)
    return Result(bfs, dfs)
