from typing import Any, List, Optional
from collections import deque

def solve(children: List[List[int]]) -> List[List[str]]:
    n = len(children)
    parent = [-1] * n
    for u in range(n):
        for c in children[u]:
            if c != -1:
                parent[c] = u
    root = parent.index(-1) if n else -1
    depth = [0] * n
    q = deque([root]) if n else deque()
    while q:
        u = q.popleft()
        for c in children[u]:
            if c != -1:
                depth[c] = depth[u] + 1
                q.append(c)
    rows = []
    for v in range(n):
        t = 'LEAF'
        if v == root:
            t = 'ROOT'
        elif children[v][0] != -1 or children[v][1] != -1:
            t = 'INTERNAL'
        rows.append([str(v), str(parent[v]), str(depth[v]), t])
    return rows
