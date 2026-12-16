from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    a = [1] + nums + [1]
    dp = [[0] * (n + 2) for _ in range(n + 2)]
    for i in range(n, 0, -1):
        for j in range(i, n + 1):
            best = 0
            for k in range(i, j + 1):
                best = max(best, a[i - 1] * a[k] * a[j + 1] + dp[i][k - 1] + dp[k + 1][j])
            dp[i][j] = best
    return dp[1][n]
