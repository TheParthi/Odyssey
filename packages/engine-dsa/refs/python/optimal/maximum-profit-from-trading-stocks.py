from typing import List


def solve(present: List[int], future: List[int], budget: int) -> int:
    dp = [0] * (budget + 1)
    for p, f in zip(present, future):
        gain = f - p
        if gain <= 0:
            continue
        for j in range(budget, p - 1, -1):
            dp[j] = max(dp[j], dp[j - p] + gain)
    return dp[budget]
