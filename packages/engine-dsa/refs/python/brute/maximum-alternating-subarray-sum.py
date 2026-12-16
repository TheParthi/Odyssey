from typing import List


def solve(nums: List[int]) -> int:
    best = nums[0]
    n = len(nums)
    for i in range(n):
        for j in range(i, n):
            total = 0
            sign = 1
            for k in range(i, j + 1):
                total += sign * nums[k]
                sign = -sign
            if total > best:
                best = total
    return best
