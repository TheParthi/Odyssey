from typing import Any, List, Optional


def solve(nums: List[int]) -> int:
    length = [1] * len(nums)
    best = 0
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] >= nums[i] and length[j] + 1 > length[i]:
                length[i] = length[j] + 1
        best = max(best, length[i])
    return best
