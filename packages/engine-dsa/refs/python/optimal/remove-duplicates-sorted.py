from typing import List


def solve(nums: List[int]) -> List[int]:
    if not nums:
        return nums
    k = 1
    for i in range(1, len(nums)):
        if nums[i] != nums[k - 1]:
            nums[k] = nums[i]
            k += 1
    return nums[:k]
