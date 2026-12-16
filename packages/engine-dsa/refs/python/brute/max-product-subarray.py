from typing import List


def solve(nums: List[int]) -> int:
    best = float("-inf")
    n = len(nums)
    for i in range(n):
        for j in range(i, n):
            prod = 1
            for k in range(i, j + 1):
                prod *= nums[k]
            best = max(best, prod)
    return best
