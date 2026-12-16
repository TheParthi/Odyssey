from typing import List


def solve(x: int, prices: List[int], pages: List[int]) -> int:
    dp = [0] * (x + 1)
    for i in range(len(prices)):
        for b in range(x, prices[i] - 1, -1):
            dp[b] = max(dp[b], dp[b - prices[i]] + pages[i])
    return dp[x]
