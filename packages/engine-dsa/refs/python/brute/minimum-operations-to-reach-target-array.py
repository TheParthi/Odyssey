from typing import List


def solve(nums: List[int], target: List[int]) -> int:
    ops = 0
    for i in range(len(nums)):
        if nums[i] == target[i]:
            continue
        seen = False
        for j in range(i):
            if nums[j] != target[j] and nums[j] == nums[i]:
                seen = True
        if not seen:
            ops += 1
    return ops
