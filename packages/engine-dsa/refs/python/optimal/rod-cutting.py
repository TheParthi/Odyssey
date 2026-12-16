from typing import List


def solve(price: List[int]) -> int:
    n = len(price)
    dp = [0] * (n + 1)
    for length in range(1, n + 1):
        for cap in range(length, n + 1):
            dp[cap] = max(dp[cap], dp[cap - length] + price[length - 1])
    return dp[n]
