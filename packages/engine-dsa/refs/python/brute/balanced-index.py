from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    for i in range(n):
        left = float(sum(nums[:i]))
        prod = 1.0
        for b in range(i + 1, n):
            prod *= nums[b]
        if left == prod:
            return i
    return -1
