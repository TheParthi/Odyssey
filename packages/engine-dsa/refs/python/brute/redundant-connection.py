from typing import Any, List, Optional

def solve(edges: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(len(edges) + 1)]
    for u, v in edges:
        seen = {u}
        stack = [u]
        while stack:
            x = stack.pop()
            for y in adj[x]:
                if y not in seen:
                    seen.add(y)
                    stack.append(y)
        if v in seen:
            return [u, v]
        adj[u].append(v)
        adj[v].append(u)
    return []
