from typing import List


def solve(nums: List[int]) -> int:
    best = float("-inf")
    for i in range(len(nums)):
        s = 0
        for j in range(i, len(nums)):
            s += nums[j]
            best = max(best, s)
    return best
