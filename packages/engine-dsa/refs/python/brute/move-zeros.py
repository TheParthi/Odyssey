from typing import List


def solve(nums: List[int]) -> List[int]:
    temp = [x for x in nums if x != 0]
    for i in range(len(nums)):
        nums[i] = temp[i] if i < len(temp) else 0
    return nums
