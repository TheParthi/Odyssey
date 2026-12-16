from typing import Any, List, Optional

def solve(heights: List[int], k: int) -> int:
    n = len(heights)
    dp = [0] * n
    for i in range(1, n):
        dp[i] = min(dp[i - j] + abs(heights[i] - heights[i - j]) for j in range(1, min(k, i) + 1))
    return dp[n - 1]
