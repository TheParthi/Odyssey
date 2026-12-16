from typing import List


def solve(nums: List[int]) -> int:
    cap = 2 * max(nums)
    dp = [-1] * cap
    dp[nums[0]] = 0
    for x in nums[1:]:
        nxt = [-1] * cap
        for p in range(1, cap):
            if dp[p] < 0:
                continue
            for v in range(p, cap, p):
                if v < x:
                    continue
                cost = dp[p] + v - x
                if nxt[v] < 0 or cost < nxt[v]:
                    nxt[v] = cost
        dp = nxt
    return min(c for c in dp if c >= 0)
