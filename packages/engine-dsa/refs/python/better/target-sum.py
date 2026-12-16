import sys
from typing import List


def solve(nums: List[int], target: int) -> int:
    sys.setrecursionlimit(10000)
    total = sum(nums)
    if total < abs(target) or (total - abs(target)) % 2 != 0:
        return 0
    need = (total - abs(target)) // 2
    memo = [[-1] * (need + 1) for _ in nums]

    def ways(i: int, rem: int) -> int:
        if i == len(nums):
            return 1 if rem == 0 else 0
        if memo[i][rem] != -1:
            return memo[i][rem]
        count = ways(i + 1, rem)
        if nums[i] <= rem:
            count += ways(i + 1, rem - nums[i])
        memo[i][rem] = count
        return count

    return ways(0, need)
