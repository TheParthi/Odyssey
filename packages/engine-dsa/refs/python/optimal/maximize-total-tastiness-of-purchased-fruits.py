from typing import List


def solve(price: List[int], tastiness: List[int], maxAmount: int, maxCoupons: int) -> int:
    dp = [[0] * (maxCoupons + 1) for _ in range(maxAmount + 1)]
    for p, t in zip(price, tastiness):
        half = p // 2
        for j in range(maxAmount, half - 1, -1):
            for k in range(maxCoupons, -1, -1):
                if j >= p:
                    dp[j][k] = max(dp[j][k], dp[j - p][k] + t)
                if k > 0:
                    dp[j][k] = max(dp[j][k], dp[j - half][k - 1] + t)
    return dp[maxAmount][maxCoupons]
