from typing import List


def solve(nums: List[int]) -> int:
    best = 0
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            a, b = nums[i], nums[j]
            while b != 0:
                a, b = b, a % b
            if a > best:
                best = a
    return best
