from typing import List


def solve(nums: List[int]) -> List[int]:
    twice: List[int] = []
    for j in range(len(nums)):
        for i in range(j):
            if nums[i] == nums[j]:
                twice.append(nums[j])
    return twice
