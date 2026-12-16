from typing import List


def solve(nums: List[int]) -> int:
    if not nums:
        return 0
    i, j = 0, len(nums) - 1
    left, right = nums[i], nums[j]
    ops = 0
    while i < j:
        if left < right:
            i += 1
            left += nums[i]
            ops += 1
        elif left > right:
            j -= 1
            right += nums[j]
            ops += 1
        else:
            i += 1
            j -= 1
            left, right = nums[i], nums[j]
    return ops
