from typing import List


def solve(n: int, cuts: List[int]) -> int:
    c = [0] + sorted(cuts) + [n]
    m = len(cuts)
    dp = [[0] * (m + 2) for _ in range(m + 2)]
    for i in range(m, 0, -1):
        for j in range(i, m + 1):
            best = float('inf')
            for p in range(i, j + 1):
                best = min(best, c[j + 1] - c[i - 1] + dp[i][p - 1] + dp[p + 1][j])
            dp[i][j] = best
    return dp[1][m]
