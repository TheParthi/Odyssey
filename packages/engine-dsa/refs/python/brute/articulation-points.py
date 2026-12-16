from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)

    def pieces(skip):
        seen = [False] * n
        count = 0
        for s in range(n):
            if s == skip or seen[s]:
                continue
            count += 1
            seen[s] = True
            stack = [s]
            while stack:
                u = stack.pop()
                for v in adj[u]:
                    if v == skip or seen[v]:
                        continue
                    seen[v] = True
                    stack.append(v)
        return count

    base = pieces(-1)
    points = [x for x in range(n) if pieces(x) > base]
    return points if points else [-1]
