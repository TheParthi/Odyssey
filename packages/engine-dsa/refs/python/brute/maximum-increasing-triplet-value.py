from typing import Any, List, Optional


def solve(nums: List[int]) -> int:
    n = len(nums)
    best = 0
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                if nums[i] < nums[j] < nums[k]:
                    best = max(best, nums[i] - nums[j] + nums[k])
    return best
