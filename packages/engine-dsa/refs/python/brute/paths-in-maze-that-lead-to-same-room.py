from typing import List


def solve(n: int, edges: List[List[int]]) -> int:
    joined = [[False] * n for _ in range(n)]
    for u, v in edges:
        joined[u][v] = True
        joined[v][u] = True
    count = 0
    for a in range(n):
        for b in range(a + 1, n):
            if not joined[a][b]:
                continue
            for c in range(b + 1, n):
                if joined[b][c] and joined[a][c]:
                    count += 1
    return count
