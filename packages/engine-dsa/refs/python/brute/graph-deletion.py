from typing import List


def solve(matrix: List[List[int]], queries: List[int]) -> List[int]:
    n = len(matrix)
    gone = [False] * n
    ans = []
    for q in queries:
        alive = [v for v in range(n) if not gone[v]]
        d = [row[:] for row in matrix]
        for m in alive:
            for i in alive:
                for j in alive:
                    if d[i][m] + d[m][j] < d[i][j]:
                        d[i][j] = d[i][m] + d[m][j]
        total = 0
        for i in alive:
            for j in alive:
                total += d[i][j]
        ans.append(total)
        gone[q] = True
    return ans
