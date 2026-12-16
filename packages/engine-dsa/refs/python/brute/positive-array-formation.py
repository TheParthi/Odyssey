from typing import List


def solve(nums: List[int]) -> int:
    ops = 0
    start = 0
    for i in range(2, len(nums)):
        s = nums[i] + nums[i - 1]
        j = i - 2
        while j >= start:
            s += nums[j]
            if s <= 0:
                break
            j -= 1
        if j >= start:
            ops += 1
            start = i + 1
    return ops
