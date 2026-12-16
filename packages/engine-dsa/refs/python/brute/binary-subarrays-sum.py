from typing import List


def solve(nums: List[int], goal: int) -> int:
    total = 0
    for i in range(len(nums)):
        s = 0
        for j in range(i, len(nums)):
            s += nums[j]
            if s == goal:
                total += 1
    return total
