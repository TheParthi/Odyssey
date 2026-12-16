from typing import Any, List, Optional


def solve(n: int, mines: List[List[int]]) -> int:
    blocked = set(r * n + c for r, c in mines)
    dp = [[n] * n for _ in range(n)]
    for i in range(n):
        left = right = up = down = 0
        for j in range(n):
            left = 0 if i * n + j in blocked else left + 1
            dp[i][j] = min(dp[i][j], left)
            right = 0 if i * n + n - 1 - j in blocked else right + 1
            dp[i][n - 1 - j] = min(dp[i][n - 1 - j], right)
            up = 0 if j * n + i in blocked else up + 1
            dp[j][i] = min(dp[j][i], up)
            down = 0 if (n - 1 - j) * n + i in blocked else down + 1
            dp[n - 1 - j][i] = min(dp[n - 1 - j][i], down)
    return max(max(row) for row in dp) if n > 0 else 0
