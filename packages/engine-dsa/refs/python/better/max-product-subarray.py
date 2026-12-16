from typing import List


def solve(nums: List[int]) -> int:
    best = float("-inf")
    for i in range(len(nums)):
        prod = 1
        for j in range(i, len(nums)):
            prod *= nums[j]
            best = max(best, prod)
    return best
