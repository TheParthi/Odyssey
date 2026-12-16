from typing import List


def solve(a: List[int]) -> int:
    n = len(a)
    dp = [0] * (n + 1)
    for i in range(n - 1, -1, -1):
        dp[i] = dp[i + 1] + 1
        end = i + a[i] + 1
        if end <= n:
            dp[i] = min(dp[i], dp[end])
    return dp[0]
