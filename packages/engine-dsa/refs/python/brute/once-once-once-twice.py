from typing import Any, List, Optional


def solve(nums: List[int]) -> List[int]:
    once = 0
    twice = 0
    for i in range(len(nums)):
        c = 0
        for j in range(len(nums)):
            if nums[j] == nums[i]:
                c += 1
        if c == 1:
            once = nums[i]
        elif c == 2:
            twice = nums[i]
    return [once, twice]
