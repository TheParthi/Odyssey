from typing import List


def solve(nums: List[int]) -> int:
    count = 0
    for i in range(len(nums)):
        for j in range(i, len(nums)):
            if nums[j] < nums[i]:
                break
            count += 1
    return count
