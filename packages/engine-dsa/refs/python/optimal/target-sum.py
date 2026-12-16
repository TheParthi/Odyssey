from typing import List


def solve(nums: List[int], target: int) -> int:
    total = sum(nums)
    t = abs(target)
    if total < t or (total - t) % 2 != 0:
        return 0
    need = (total - t) // 2
    dp = [0] * (need + 1)
    dp[0] = 1
    for x in nums:
        for s in range(need, x - 1, -1):
            dp[s] += dp[s - x]
    return dp[need]
