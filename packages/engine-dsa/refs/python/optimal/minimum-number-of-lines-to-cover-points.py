from typing import List


def solve(points: List[List[int]]) -> int:
    n = len(points)
    full = (1 << n) - 1
    line = [[0] * n for _ in range(n)]
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(n):
                if (points[j][0] - points[i][0]) * (points[k][1] - points[i][1]) == (points[j][1] - points[i][1]) * (points[k][0] - points[i][0]):
                    line[i][j] |= 1 << k
    dp = [0] * (full + 1)
    for mask in range(full - 1, -1, -1):
        i = 0
        while mask & (1 << i):
            i += 1
        best = 1
        if (mask | (1 << i)) != full:
            best = n
            for j in range(i + 1, n):
                if not mask & (1 << j):
                    best = min(best, 1 + dp[mask | line[i][j]])
        dp[mask] = best
    return dp[0]
