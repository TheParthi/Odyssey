from typing import List


def solve(prob: List[float], target: int) -> float:
    dp = [0.0] * (target + 1)
    dp[0] = 1.0
    for i, p in enumerate(prob):
        for j in range(min(i + 1, target), 0, -1):
            dp[j] = dp[j] * (1 - p) + dp[j - 1] * p
        dp[0] = dp[0] * (1 - p)
    return dp[target]
