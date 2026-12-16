from typing import List


def solve(nums: List[int]) -> int:
    best = nums[0]
    n = len(nums)
    for i in range(n):
        total = 0
        sign = 1
        for j in range(i, n):
            total += sign * nums[j]
            sign = -sign
            best = max(best, total)
    return best
