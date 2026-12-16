from typing import List


def solve(n: int, grid: List[str]) -> int:
    MOD = 1000000007
    dp = [[0] * n for _ in range(n)]
    for r in range(n):
        for c in range(n):
            if grid[r][c] == '*':
                dp[r][c] = 0
            elif r == 0 and c == 0:
                dp[r][c] = 1
            else:
                up = dp[r - 1][c] if r > 0 else 0
                left = dp[r][c - 1] if c > 0 else 0
                dp[r][c] = (up + left) % MOD
    return dp[n - 1][n - 1]
