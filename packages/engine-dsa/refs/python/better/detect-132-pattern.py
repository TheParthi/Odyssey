from typing import List


def solve(nums: List[int]) -> bool:
    n = len(nums)
    low = nums[0]
    for j in range(1, n):
        for k in range(j + 1, n):
            if low < nums[k] < nums[j]:
                return True
        low = min(low, nums[j])
    return False
