from typing import List


def solve(arr: List[int]) -> int:
    n = len(arr)
    dp = [[0] * (n + 2) for _ in range(n + 2)]
    for i in range(n - 1, -1, -1):
        for j in range(i, n):
            dp[i][j] = 1 + dp[i + 1][j]
            if j > i and arr[i] == arr[i + 1]:
                dp[i][j] = min(dp[i][j], 1 + dp[i + 2][j])
            for k in range(i + 2, j + 1):
                if arr[i] == arr[k]:
                    dp[i][j] = min(dp[i][j], dp[i + 1][k - 1] + dp[k + 1][j])
    return dp[0][n - 1]
