from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    if n < 2:
        return 0
    dp = [[0] * n for _ in range(n)]
    for i in range(n - 2, 0, -1):
        for j in range(i + 1, n):
            best = float('inf')
            for k in range(i, j):
                cost = dp[i][k] + dp[k + 1][j] + nums[i - 1] * nums[k] * nums[j]
                if cost < best:
                    best = cost
            dp[i][j] = best
    return dp[1][n - 1]
