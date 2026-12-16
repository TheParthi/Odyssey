from typing import List


def solve(nums: List[int]) -> List[int]:
    twice = []
    for j in range(len(nums)):
        v = abs(nums[j])
        if nums[v - 1] < 0:
            twice.append(v)
        else:
            nums[v - 1] = -nums[v - 1]
    return twice
