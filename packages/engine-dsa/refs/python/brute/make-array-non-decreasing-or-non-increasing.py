from typing import List


def solve(nums: List[int]) -> int:
    vals = sorted(set(nums))

    def cost(arr):
        dp = [0] * len(vals)
        for x in arr:
            best = None
            nxt = []
            for j in range(len(vals)):
                best = dp[j] if best is None else min(best, dp[j])
                nxt.append(best + abs(x - vals[j]))
            dp = nxt
        return min(dp) if dp else 0

    return min(cost(nums), cost(nums[::-1]))
