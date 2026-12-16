from typing import List


def solve(nums: List[int]) -> int:
    for i in range(len(nums)):
        f = sum(1 for x in nums if x == nums[i])
        unique = True
        for j in range(len(nums)):
            g = sum(1 for x in nums if x == nums[j])
            if nums[j] != nums[i] and g == f:
                unique = False
        if unique:
            return nums[i]
    return -1
