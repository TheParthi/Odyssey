from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> int:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    reach = []
    for s in range(n):
        seen = [False] * n
        seen[s] = True
        stack = [s]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if seen[v]:
                    continue
                seen[v] = True
                stack.append(v)
        reach.append(seen)
    done = [False] * n
    count = 0
    for u in range(n):
        if done[u]:
            continue
        count += 1
        for v in range(n):
            if reach[u][v] and reach[v][u]:
                done[v] = True
    return count
