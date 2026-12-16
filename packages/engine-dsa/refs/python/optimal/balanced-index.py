from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    cap = 1 + sum(nums)
    right = [1] * n
    for i in range(n - 2, -1, -1):
        right[i] = min(cap, right[i + 1] * nums[i + 1])
    left = 0
    for i in range(n):
        if left == right[i]:
            return i
        left += nums[i]
    return -1
