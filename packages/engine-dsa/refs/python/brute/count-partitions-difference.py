import sys
from typing import List


def solve(nums: List[int], d: int) -> int:
    sys.setrecursionlimit(10000)
    MOD = 1000000007
    total = sum(nums)
    if total < d or (total - d) % 2 == 1:
        return 0

    def ways(i: int, t: int) -> int:
        if i < 0:
            return 1 if t == 0 else 0
        return (ways(i - 1, t) + (ways(i - 1, t - nums[i]) if nums[i] <= t else 0)) % MOD

    return ways(len(nums) - 1, (total - d) // 2)
