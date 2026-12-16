from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> List[str]:
    matrix = [[0] * n for _ in range(n)]
    adj = [[] for _ in range(n)]
    for u, v in edges:
        matrix[u][v] = 1
        adj[u].append(v)
    lines = [' '.join(map(str, row)) for row in matrix]
    for i in range(n):
        adj[i].sort()
        lines.append(' '.join([str(i) + ':'] + [str(x) for x in adj[i]]))
    return lines
