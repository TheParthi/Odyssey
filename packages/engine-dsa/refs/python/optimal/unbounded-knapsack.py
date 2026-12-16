from typing import List


def solve(wt: List[int], val: List[int], W: int) -> int:
    dp = [0] * (W + 1)
    for w, v in zip(wt, val):
        for cap in range(w, W + 1):
            dp[cap] = max(dp[cap], dp[cap - w] + v)
    return dp[W]
